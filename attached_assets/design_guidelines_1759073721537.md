Looking at your Government Service App frontend, I can see you've already implemented a comprehensive design system. Here are the design guidelines based on your existing implementation:

## Design Approach
**System-Based Approach**: Your app follows a government service design pattern focusing on accessibility, clarity, and trust. The design prioritizes function over form while maintaining visual appeal through thoughtful use of color and typography.

## Core Design Elements

### A. Color Palette
**Primary Colors (Government Blue Theme):**
- Primary: 213 91% 45% (main brand blue)
- Primary Dark: 214 83% 41% (darker blue for depth)
- Primary Light: 213 94% 68% (lighter blue for backgrounds)

**Secondary & Status Colors:**
- Success: 142 76% 36% (green for positive actions)
- Warning: 32 95% 44% (orange for alerts)
- Error: 0 84% 60% (red for errors)
- Gray Scale: 215 20% 65% to 222 84% 5% (comprehensive gray palette)

**Background Treatments:**
- Primary gradient backgrounds using subtle blue tints
- Clean white cards with soft shadows
- Radial gradient overlays for depth (very subtle, 3% opacity)

### B. Typography
**Font Family**: Inter (Google Fonts) - modern, highly legible system font
**Hierarchy**:
- Headers: 800 weight, gradient text effects for brand elements
- Body: 400-500 weight for readability
- UI Elements: 500-600 weight for emphasis
- Mobile-responsive scaling using clamp() functions

### C. Layout System
**Spacing Units**: Consistent use of CSS custom properties
- --space-xs to --space-2xl (0.5rem to 3rem)
- Mobile-first responsive approach
- Grid-based layouts for feature blocks

**Component Spacing**:
- Cards: 1rem to 1.5rem padding
- Buttons: 0.75rem to 1rem padding
- Sections: 2rem to 3rem margins

### D. Component Library

**Navigation**:
- Sticky header with blur backdrop
- Consistent back button styling
- Language toggle with smooth transitions

**Cards & Blocks**:
- Feature cards with gradient overlays
- Rounded corners (8px to 16px radius)
- Subtle shadows with multiple layers
- Hover effects with transform and glow

**Forms**:
- Clean input styling with focus states
- Tab-based form switching
- Voice input integration buttons

**Buttons**:
- Primary: Gradient blue backgrounds
- Secondary: Gray backgrounds with borders
- Voice buttons: Microphone icons with active states
- Consistent 48px minimum touch targets for mobile

**Status Indicators**:
- Color-coded complaint status
- Progress indicators for children features
- Notification badges

### E. Accessibility Features

**Voice Integration**:
- Prominent voice assistant toggles
- Visual feedback for voice input states
- Speech synthesis for navigation

**Multi-language Support**:
- Hindi/English toggle in header
- Dynamic text replacement system
- Placeholder text localization

**Mobile Optimization**:
- Touch-friendly 48px minimum targets
- Responsive header that stacks on mobile
- Optimized spacing for small screens

**Color & Contrast**:
- High contrast text combinations
- Status colors with sufficient differentiation
- Consistent focus states for keyboard navigation

## Key Design Principles

1. **Government Trust**: Professional blue color scheme with official aesthetic
2. **Accessibility First**: Large touch targets, voice integration, multi-language support
3. **Progressive Enhancement**: Works on all devices with graceful degradation
4. **Information Hierarchy**: Clear visual hierarchy using size, weight, and color
5. **Consistent Patterns**: Reusable components with consistent styling
6. **Performance**: Efficient CSS with minimal animations, optimized for government infrastructure

## Critical Implementation Notes

- Maintain existing CSS custom property structure
- Preserve mobile-first responsive breakpoints
- Keep voice assistant integration prominent
- Ensure consistent spacing using defined variables
- Maintain accessibility features (screen readers, keyboard navigation)
- Use established gradient patterns for visual consistency

The design successfully balances government service requirements with modern UX patterns, creating a trustworthy and accessible digital experience for citizens and officials.