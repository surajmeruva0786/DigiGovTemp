import { Request, Response } from 'express';
import { storage } from '../storage';
import { InsertScheme } from '@shared/schema';
import { AuthenticatedRequest } from '../middleware/auth';
import { extractStateFromAadhaar } from '../services/auth';

export const getAllSchemes = async (req: Request, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const search = req.query.search as string;
    const category = req.query.category as string;
    const state = req.query.state as string;

    let query: any = { isActive: true };

    // Search functionality
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query.$or = [
        { name: searchRegex },
        { description: searchRegex },
        { aiKeywords: { $in: [searchRegex] } },
        { eligibilityCriteria: { $in: [searchRegex] } }
      ];
    }

    if (category) {
      query.category = category;
    }

    if (state) {
      query.$or = [
        { targetStates: { $in: [state] } },
        { targetStates: { $size: 0 } } // Schemes with no specific state targeting
      ];
    }

    // Simplified for now - get all schemes and filter/paginate in memory
    let allSchemes = await storage.getAllSchemes();
    
    // Apply search filter if provided
    if (search) {
      allSchemes = await storage.searchSchemes(search);
    }
    
    // Apply pagination in memory
    const schemes = allSchemes
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(skip, skip + limit);
    
    const total = allSchemes.length;

    res.json({
      schemes,
      pagination: {
        current: page,
        total: Math.ceil(total / limit),
        count: total
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch schemes' });
  }
};

export const getSchemeById = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
  try {
    const scheme = await storage.getScheme(req.params.id);

    if (!scheme || !scheme.isActive) {
      res.status(404).json({ message: 'Scheme not found' });
      return;
    }

    res.json({ scheme });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch scheme' });
  }
};

export const getEligibleSchemes = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const user = await storage.getUser(req.user.userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const userState = extractStateFromAadhaar(user.aadhaarNumber);
    const userAge = calculateAge(user.createdAt); // Approximate age based on account creation

    let query: any = { 
      isActive: true,
      $or: [
        { targetStates: { $in: [userState] } },
        { targetStates: { $size: 0 } }
      ]
    };

    // Age-based filtering
    if (userAge) {
      query.$and = [
        {
          $or: [
            { 'ageGroup.min': { $exists: false } },
            { 'ageGroup.min': { $lte: userAge } }
          ]
        },
        {
          $or: [
            { 'ageGroup.max': { $exists: false } },
            { 'ageGroup.max': { $gte: userAge } }
          ]
        }
      ];
    }

    const schemes = await SchemeModel.find(query)
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({ schemes, userState, userAge });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch eligible schemes' });
  }
};

export const searchSchemes = async (req: Request, res: Response): Promise<void> => {
  try {
    const query = req.query.q as string;
    const category = req.query.category as string;
    const state = req.query.state as string;

    if (!query || query.trim().length < 2) {
      res.status(400).json({ message: 'Search query must be at least 2 characters' });
      return;
    }

    // Simple AI/NLP search using keywords and text matching
    const searchTerms = query.toLowerCase().split(' ').filter(term => term.length > 2);
    
    let searchQuery: any = {
      isActive: true,
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } },
        { eligibilityCriteria: { $in: [new RegExp(query, 'i')] } },
        { aiKeywords: { $in: searchTerms.map(term => new RegExp(term, 'i')) } }
      ]
    };

    if (category) {
      searchQuery.category = category;
    }

    if (state) {
      searchQuery.$and = [
        searchQuery,
        {
          $or: [
            { targetStates: { $in: [state] } },
            { targetStates: { $size: 0 } }
          ]
        }
      ];
    }

    const schemes = await SchemeModel.find(searchQuery)
      .sort({ createdAt: -1 })
      .limit(50);

    // Score schemes based on relevance
    const scoredSchemes = schemes.map(scheme => {
      let score = 0;
      const schemeText = `${scheme.name} ${scheme.description} ${scheme.aiKeywords.join(' ')}`.toLowerCase();
      
      searchTerms.forEach(term => {
        const occurrences = (schemeText.match(new RegExp(term, 'g')) || []).length;
        score += occurrences;
      });

      return { ...scheme.toObject(), relevanceScore: score };
    });

    // Sort by relevance score
    scoredSchemes.sort((a, b) => b.relevanceScore - a.relevanceScore);

    res.json({ 
      schemes: scoredSchemes,
      searchQuery: query,
      resultsCount: scoredSchemes.length
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to search schemes' });
  }
};

export const getSchemeCategories = async (req: Request, res: Response): Promise<void> => {
  try {
    const categories = await SchemeModel.distinct('category', { isActive: true });
    
    const categoriesWithCount = await Promise.all(
      categories.map(async (category) => {
        const count = await SchemeModel.countDocuments({ category, isActive: true });
        return { category, count };
      })
    );

    res.json({ categories: categoriesWithCount });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch categories' });
  }
};

// Admin functions (would need admin authentication in real implementation)
export const createScheme = async (req: Request<{}, {}, InsertScheme>, res: Response): Promise<void> => {
  try {
    // Generate AI keywords based on scheme content
    const aiKeywords = generateAIKeywords(req.body);
    
    const scheme = new SchemeModel({
      ...req.body,
      aiKeywords
    });

    await scheme.save();

    res.status(201).json({
      message: 'Scheme created successfully',
      scheme: {
        id: scheme._id,
        name: scheme.name,
        category: scheme.category
      }
    });
  } catch (error) {
    console.error('Create scheme error:', error);
    res.status(500).json({ message: 'Failed to create scheme' });
  }
};

export const updateScheme = async (req: Request<{ id: string }, {}, Partial<InsertScheme>>, res: Response): Promise<void> => {
  try {
    const scheme = await SchemeModel.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    if (!scheme) {
      res.status(404).json({ message: 'Scheme not found' });
      return;
    }

    res.json({
      message: 'Scheme updated successfully',
      scheme
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update scheme' });
  }
};

// Helper functions
function calculateAge(birthDate: Date): number {
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  
  return age;
}

function generateAIKeywords(scheme: InsertScheme): string[] {
  const keywords = new Set<string>();
  
  // Extract keywords from name and description
  const text = `${scheme.name} ${scheme.description}`.toLowerCase();
  const words = text.match(/\b\w{4,}\b/g) || [];
  
  words.forEach(word => {
    if (!commonWords.includes(word)) {
      keywords.add(word);
    }
  });
  
  // Add category-specific keywords
  const categoryKeywords = getCategoryKeywords(scheme.category);
  categoryKeywords.forEach(keyword => keywords.add(keyword));
  
  // Add benefit type keywords
  keywords.add(scheme.benefitType);
  
  return Array.from(keywords);
}

function getCategoryKeywords(category: string): string[] {
  const keywordMap: Record<string, string[]> = {
    'education': ['student', 'scholarship', 'school', 'college', 'university', 'learning', 'books', 'fees'],
    'healthcare': ['medical', 'health', 'hospital', 'treatment', 'medicine', 'doctor', 'insurance'],
    'housing': ['home', 'house', 'construction', 'property', 'shelter', 'building'],
    'employment': ['job', 'work', 'employment', 'skill', 'training', 'income', 'livelihood'],
    'agriculture': ['farmer', 'farming', 'crop', 'irrigation', 'seeds', 'fertilizer', 'livestock'],
    'social_security': ['pension', 'welfare', 'support', 'assistance', 'security'],
    'women_empowerment': ['women', 'girl', 'female', 'mother', 'empowerment', 'safety'],
    'senior_citizen': ['senior', 'elderly', 'old', 'age', 'retirement', 'pension']
  };
  
  return keywordMap[category] || [];
}

const commonWords = [
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was', 'one', 
  'our', 'out', 'day', 'get', 'has', 'him', 'his', 'how', 'man', 'new', 'now', 'old', 'see', 
  'two', 'way', 'who', 'boy', 'did', 'its', 'let', 'put', 'say', 'she', 'too', 'use'
];
