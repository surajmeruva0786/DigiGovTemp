import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Search, 
  Filter,
  GraduationCap,
  Heart,
  Home,
  Briefcase,
  Wheat,
  Shield,
  Users,
  Clock,
  ExternalLink,
  Phone,
  Mail,
  MapPin,
  IndianRupee,
  Calendar,
  FileText
} from 'lucide-react';

export default function Schemes() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  const { data: schemesData, isLoading } = useQuery({
    queryKey: ['/api/schemes', { search: searchQuery, category: selectedCategory }],
    select: (data) => data.schemes
  });

  const { data: eligibleSchemesData } = useQuery({
    queryKey: ['/api/schemes/eligible'],
    select: (data) => data.schemes
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['/api/schemes/categories'],
    select: (data) => data.categories
  });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'education': return <GraduationCap className="h-5 w-5" />;
      case 'healthcare': return <Heart className="h-5 w-5" />;
      case 'housing': return <Home className="h-5 w-5" />;
      case 'employment': return <Briefcase className="h-5 w-5" />;
      case 'agriculture': return <Wheat className="h-5 w-5" />;
      case 'social_security': return <Shield className="h-5 w-5" />;
      case 'women_empowerment': return <Users className="h-5 w-5" />;
      case 'senior_citizen': return <Clock className="h-5 w-5" />;
      default: return <FileText className="h-5 w-5" />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'education': return 'bg-blue-100 text-blue-800';
      case 'healthcare': return 'bg-red-100 text-red-800';
      case 'housing': return 'bg-green-100 text-green-800';
      case 'employment': return 'bg-purple-100 text-purple-800';
      case 'agriculture': return 'bg-yellow-100 text-yellow-800';
      case 'social_security': return 'bg-indigo-100 text-indigo-800';
      case 'women_empowerment': return 'bg-pink-100 text-pink-800';
      case 'senior_citizen': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getBenefitTypeIcon = (type: string) => {
    switch (type) {
      case 'financial': return <IndianRupee className="h-4 w-4" />;
      case 'service': return <Users className="h-4 w-4" />;
      case 'subsidy': return <Shield className="h-4 w-4" />;
      case 'certificate': return <FileText className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const isEligible = (schemeId: string) => {
    return eligibleSchemesData?.some((scheme: any) => scheme.id === schemeId);
  };

  const SchemeCard = ({ scheme }: { scheme: any }) => (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div className={`p-2 rounded-lg ${getCategoryColor(scheme.category).replace('text-', 'text-').replace('bg-', 'bg-')}/10`}>
              {getCategoryIcon(scheme.category)}
            </div>
            <div className="flex-1">
              <CardTitle className="text-lg mb-2">{scheme.name}</CardTitle>
              <CardDescription className="line-clamp-2">{scheme.description}</CardDescription>
            </div>
          </div>
          {isEligible(scheme.id) && (
            <Badge className="bg-green-100 text-green-800">Eligible</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {getBenefitTypeIcon(scheme.benefitType)}
              <span className="text-sm font-medium capitalize">{scheme.benefitType.replace('_', ' ')}</span>
            </div>
            {scheme.benefitAmount && (
              <span className="font-semibold text-government-schemes">
                {formatAmount(scheme.benefitAmount)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge variant="outline" className={getCategoryColor(scheme.category)}>
              {scheme.category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
            </Badge>
            {scheme.targetStates?.length > 0 && (
              <Badge variant="outline">
                <MapPin className="h-3 w-3 mr-1" />
                {scheme.targetStates.length === 1 ? scheme.targetStates[0] : `${scheme.targetStates.length} states`}
              </Badge>
            )}
          </div>

          {scheme.applicationDeadline && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>Deadline: {new Date(scheme.applicationDeadline).toLocaleDateString()}</span>
            </div>
          )}

          <div className="space-y-2">
            <h4 className="font-medium text-sm">Eligibility Criteria:</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              {scheme.eligibilityCriteria.slice(0, 3).map((criteria: string, index: number) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="w-1 h-1 bg-current rounded-full mt-2 flex-shrink-0"></span>
                  <span className="line-clamp-1">{criteria}</span>
                </li>
              ))}
              {scheme.eligibilityCriteria.length > 3 && (
                <li className="text-xs text-muted-foreground">
                  +{scheme.eligibilityCriteria.length - 3} more criteria
                </li>
              )}
            </ul>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              {scheme.officialWebsite && (
                <Button variant="outline" size="sm" asChild data-testid={`button-scheme-website-${scheme.id}`}>
                  <a href={scheme.officialWebsite} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-3 w-3 mr-1" />
                    Website
                  </a>
                </Button>
              )}
              {scheme.contactInfo?.phone && (
                <Button variant="outline" size="sm" asChild data-testid={`button-scheme-phone-${scheme.id}`}>
                  <a href={`tel:${scheme.contactInfo.phone}`}>
                    <Phone className="h-3 w-3 mr-1" />
                    Call
                  </a>
                </Button>
              )}
            </div>
            <Button 
              size="sm" 
              className={isEligible(scheme.id) ? "bg-government-schemes hover:bg-government-schemes/90" : ""}
              variant={isEligible(scheme.id) ? "default" : "outline"}
              data-testid={`button-apply-scheme-${scheme.id}`}
            >
              {isEligible(scheme.id) ? 'Apply Now' : 'Check Eligibility'}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Government Schemes</h1>
          <p className="text-muted-foreground">Discover and apply for government schemes and benefits</p>
        </div>

        {/* Search and Filters */}
        <div className="mb-8 space-y-4">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search schemes by name, description, or keywords..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search-schemes"
              />
            </div>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-48" data-testid="select-scheme-category">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Categories</SelectItem>
                {categoriesData?.map((cat: any) => (
                  <SelectItem key={cat.category} value={cat.category}>
                    {cat.category.replace('_', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())} ({cat.count})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Category Quick Filters */}
          <div className="flex flex-wrap gap-2">
            {categoriesData?.slice(0, 6).map((cat: any) => (
              <Button
                key={cat.category}
                variant={selectedCategory === cat.category ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(selectedCategory === cat.category ? '' : cat.category)}
                className="flex items-center gap-2"
                data-testid={`button-category-${cat.category}`}
              >
                {getCategoryIcon(cat.category)}
                {cat.category.replace('_', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
                <Badge variant="secondary" className="ml-1">{cat.count}</Badge>
              </Button>
            ))}
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 max-w-md">
            <TabsTrigger value="all" data-testid="tab-all-schemes">All Schemes</TabsTrigger>
            <TabsTrigger value="eligible" data-testid="tab-eligible-schemes">
              Eligible for You
              {eligibleSchemesData?.length > 0 && (
                <Badge variant="secondary" className="ml-2">{eligibleSchemesData.length}</Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-6">
            {isLoading ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Loading schemes...</p>
              </div>
            ) : schemesData?.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {schemesData.map((scheme: any) => (
                  <SchemeCard key={scheme.id} scheme={scheme} />
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <GraduationCap className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" />
                  <h3 className="text-lg font-medium text-card-foreground mb-2">No Schemes Found</h3>
                  <p className="text-muted-foreground mb-6">
                    Try adjusting your search terms or filters to find relevant schemes.
                  </p>
                  <Button 
                    variant="outline"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('');
                    }}
                    data-testid="button-clear-filters"
                  >
                    Clear Filters
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="eligible" className="space-y-6">
            {eligibleSchemesData?.length > 0 ? (
              <>
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                  <div className="flex items-start gap-3">
                    <Shield className="h-5 w-5 text-green-600 mt-0.5" />
                    <div>
                      <h3 className="font-medium text-green-800">Schemes You're Eligible For</h3>
                      <p className="text-sm text-green-700 mt-1">
                        Based on your profile, you qualify for {eligibleSchemesData.length} government schemes. 
                        Apply now to access these benefits.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {eligibleSchemesData.map((scheme: any) => (
                    <SchemeCard key={scheme.id} scheme={scheme} />
                  ))}
                </div>
              </>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <Shield className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" />
                  <h3 className="text-lg font-medium text-card-foreground mb-2">No Eligible Schemes Found</h3>
                  <p className="text-muted-foreground mb-6">
                    Based on your current profile, no schemes match your eligibility criteria. 
                    Update your profile information or check back later for new schemes.
                  </p>
                  <div className="flex gap-4 justify-center">
                    <Button variant="outline" data-testid="button-update-profile">
                      Update Profile
                    </Button>
                    <Button 
                      onClick={() => setActiveTab('all')}
                      data-testid="button-browse-all"
                    >
                      Browse All Schemes
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* Stats Footer */}
        {(schemesData?.length > 0 || eligibleSchemesData?.length > 0) && (
          <div className="mt-12 pt-8 border-t border-border">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 text-center">
              <div>
                <div className="text-2xl font-bold text-government-schemes">{schemesData?.length || 0}</div>
                <div className="text-sm text-muted-foreground">Total Schemes</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-government-schemes">{eligibleSchemesData?.length || 0}</div>
                <div className="text-sm text-muted-foreground">Eligible for You</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-government-schemes">{categoriesData?.length || 0}</div>
                <div className="text-sm text-muted-foreground">Categories</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-government-schemes">
                  {categoriesData?.reduce((sum: number, cat: any) => sum + cat.count, 0) || 0}
                </div>
                <div className="text-sm text-muted-foreground">Active Programs</div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
