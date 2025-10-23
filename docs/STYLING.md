# EntGradeSec Styling Guide

## 🎨 Design System Overview

EntGradeSec uses a **professional enterprise design system** inspired by industry-leading security applications like Kaspersky. The styling follows **modern CSS architecture** with **custom properties**, **component-based design**, and **consistent visual hierarchy**.

## 📋 Table of Contents

- [Design Tokens](#design-tokens)
- [Component Library](#component-library)
- [Layout System](#layout-system)
- [Typography System](#typography-system)
- [Color System](#color-system)
- [Animation System](#animation-system)
- [Responsive Design](#responsive-design)
- [CSS Architecture](#css-architecture)

---

## 🎯 Design Tokens

### Color Palette

```css
:root {
  /* Primary Dark Theme */
  --primary-dark: #0d1421;        /* Main background */
  --secondary-dark: #1a2332;      /* Headers, sidebar */
  --tertiary-dark: #2a3441;       /* Cards, modules */
  
  /* Accent Colors */
  --accent-green: #00d084;         /* Primary brand (Kaspersky-inspired) */
  --accent-teal: #3fe6ca;          /* Secondary accent */
  --accent-blue: #4a90e2;          /* Information */
  --danger-red: #ff4757;           /* Errors, threats */
  --warning-orange: #ffa726;       /* Warnings, caution */
  
  /* Text Colors */
  --text-primary: #ffffff;         /* Primary text */
  --text-secondary: #b8c5d1;       /* Secondary text */
  --text-muted: #8492a6;           /* Muted, disabled text */
  
  /* Background Variations */
  --bg-primary: #0d1421;           /* Main background */
  --bg-secondary: #1a2332;         /* Header background */
  --bg-tertiary: #2a3441;          /* Control backgrounds */
  --bg-card: #1e2a3a;             /* Card backgrounds */
  --bg-hover: #2d3a4b;            /* Hover states */
  
  /* Borders */
  --border-color: #334155;         /* Standard borders */
  --border-accent: var(--accent-green); /* Accent borders */
}
```

### Shadow System

```css
:root {
  /* Shadow Hierarchy */
  --shadow-sm: 0 2px 4px rgba(0, 0, 0, 0.3);      /* Small elements */
  --shadow-md: 0 4px 12px rgba(0, 0, 0, 0.4);     /* Cards, buttons */
  --shadow-lg: 0 8px 24px rgba(0, 0, 0, 0.5);     /* Modals, overlays */
  --shadow-glow: 0 0 20px rgba(0, 208, 132, 0.3); /* Accent glow */
}
```

### Spacing System

```css
:root {
  /* Consistent Spacing Scale */
  --space-xs: 4px;    /* Tiny spacing */
  --space-sm: 8px;    /* Small spacing */
  --space-md: 16px;   /* Medium spacing */
  --space-lg: 24px;   /* Large spacing */
  --space-xl: 32px;   /* Extra large spacing */
  --space-2xl: 48px;  /* Double extra large */
}
```

### Typography Scale

```css
:root {
  /* Font System */
  --font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 
                 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;
  
  /* Font Sizes */
  --font-xs: 11px;    /* Small labels */
  --font-sm: 12px;    /* Captions */
  --font-base: 14px;  /* Base text */
  --font-lg: 16px;    /* Large text */
  --font-xl: 18px;    /* Headings */
  --font-2xl: 24px;   /* Large headings */
  --font-3xl: 28px;   /* Page titles */
  
  /* Font Weights */
  --font-normal: 400;
  --font-medium: 500;
  --font-semibold: 600;
  --font-bold: 700;
}
```

---

## 🧩 Component Library

### Navigation Components

#### Sidebar Navigation
```css
.sidebar {
  width: 280px;
  background: linear-gradient(180deg, var(--bg-secondary) 0%, var(--tertiary-dark) 100%);
  border-right: 1px solid var(--border-color);
  box-shadow: var(--shadow-lg);
}

.nav-item {
  display: flex;
  align-items: center;
  padding: 14px 20px;
  color: var(--text-secondary);
  border-left: 3px solid transparent;
  transition: all 0.2s ease;
}

.nav-item:hover {
  background-color: var(--bg-hover);
  border-left-color: var(--accent-green);
  color: var(--text-primary);
}

.nav-item.active {
  background-color: var(--bg-hover);
  color: var(--accent-green);
  border-left-color: var(--accent-green);
  box-shadow: inset 0 0 0 1px rgba(0, 208, 132, 0.1);
}
```

#### Logo Component
```css
.logo {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo-icon {
  font-size: 32px;
  filter: drop-shadow(0 0 8px var(--accent-green));
}

.brand {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.5px;
}

.tagline {
  font-size: 11px;
  color: var(--accent-green);
  text-transform: uppercase;
  letter-spacing: 1px;
  font-weight: 600;
}
```

### Card Components

#### Metric Cards
```css
.metric-card {
  background: linear-gradient(135deg, var(--bg-card) 0%, var(--bg-tertiary) 100%);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 24px;
  position: relative;
  transition: all 0.3s ease;
}

.metric-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: var(--accent-blue);
}

.metric-card.secure::before {
  background: var(--accent-green);
}

.metric-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: var(--accent-green);
}
```

#### Status Cards
```css
.status-card {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 32px;
  box-shadow: var(--shadow-sm);
}

.status-indicator.large {
  display: flex;
  align-items: center;
  gap: 24px;
}

.status-circle {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--accent-green) 0%, var(--accent-teal) 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36px;
  box-shadow: var(--shadow-glow);
}
```

### Button Components

#### Action Buttons
```css
.action-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.action-btn:hover {
  background: var(--bg-hover);
  border-color: var(--accent-green);
  color: var(--text-primary);
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.action-btn.primary {
  background: linear-gradient(135deg, var(--accent-green) 0%, #00b572 100%);
  border-color: var(--accent-green);
  color: var(--bg-primary);
  font-weight: 600;
}

.action-btn.primary:hover {
  box-shadow: var(--shadow-glow);
}
```

#### Header Buttons
```css
.header-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.header-btn.primary {
  background: linear-gradient(135deg, var(--accent-green) 0%, #00b572 100%);
  border-color: var(--accent-green);
  color: var(--bg-primary);
  font-weight: 600;
}
```

### Form Components

#### Toggle Switches
```css
.toggle-switch {
  width: 44px;
  height: 24px;
  background: var(--bg-tertiary);
  border-radius: 12px;
  position: relative;
  transition: background 0.2s ease;
  cursor: pointer;
}

.toggle-switch.on {
  background: var(--accent-green);
}

.toggle-switch::after {
  content: '';
  width: 20px;
  height: 20px;
  background: white;
  border-radius: 50%;
  position: absolute;
  top: 2px;
  left: 2px;
  transition: transform 0.2s ease;
}

.toggle-switch.on::after {
  transform: translateX(20px);
}
```

#### Status Badges
```css
.status-badge {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: rgba(0, 208, 132, 0.1);
  border: 1px solid var(--accent-green);
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.status-badge.online {
  color: var(--accent-green);
}

.status-dot {
  width: 8px;
  height: 8px;
  background: var(--accent-green);
  border-radius: 50%;
  box-shadow: 0 0 8px var(--accent-green);
  animation: pulse 2s infinite;
}
```

---

## 📐 Layout System

### Application Layout
```css
.entgrade-app {
  height: 100vh;
  display: flex;
  background-color: var(--bg-primary);
}

.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.content-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px 32px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
}

.content-body {
  flex: 1;
  padding: 32px;
  overflow-y: auto;
  background: var(--bg-primary);
}
```

### Grid Systems

#### Dashboard Grid
```css
.dashboard-grid {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 24px;
  max-width: 1400px;
}

.metric-cards {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}
```

#### Module Grids
```css
.protection-modules,
.scan-type-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
}

.action-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}
```

---

## 🔤 Typography System

### Heading Hierarchy
```css
.page-title h1 {
  font-size: 28px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 4px;
  letter-spacing: -0.5px;
}

.page-subtitle {
  font-size: 14px;
  color: var(--text-muted);
  margin: 0;
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 20px;
}
```

### Text Styles
```css
.metric-value {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.5px;
}

.metric-label {
  font-size: 14px;
  color: var(--text-secondary);
  font-weight: 600;
}

.metric-trend {
  font-size: 12px;
  color: var(--text-muted);
}

.event-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.event-desc {
  font-size: 13px;
  color: var(--text-secondary);
}

.event-time {
  font-size: 11px;
  color: var(--text-muted);
}
```

---

## 🌈 Color System

### Semantic Colors

#### Success States
```css
.status-success {
  color: var(--accent-green);
}

.bg-success {
  background-color: rgba(0, 208, 132, 0.1);
  border-color: var(--accent-green);
}
```

#### Danger States
```css
.status-danger {
  color: var(--danger-red);
}

.bg-danger {
  background-color: rgba(255, 71, 87, 0.1);
  border-color: var(--danger-red);
}
```

#### Warning States
```css
.status-warning {
  color: var(--warning-orange);
}

.bg-warning {
  background-color: rgba(255, 167, 38, 0.1);
  border-color: var(--warning-orange);
}
```

#### Information States
```css
.status-info {
  color: var(--accent-blue);
}

.bg-info {
  background-color: rgba(74, 144, 226, 0.1);
  border-color: var(--accent-blue);
}
```

### Event Severity Colors
```css
.event-item.critical {
  border-left-color: var(--danger-red);
  background: rgba(255, 71, 87, 0.05);
}

.event-item.high {
  border-left-color: var(--warning-orange);
  background: rgba(255, 167, 38, 0.05);
}

.event-item.medium {
  border-left-color: var(--accent-blue);
  background: rgba(74, 144, 226, 0.05);
}

.event-item.low {
  border-left-color: var(--accent-green);
  background: rgba(0, 208, 132, 0.05);
}
```

---

## ⚡ Animation System

### Keyframe Animations
```css
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@keyframes slideUp {
  from { 
    height: 0;
    opacity: 0;
  }
  to { 
    height: var(--height, 50%);
    opacity: 1;
  }
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
```

### Transition System
```css
/* Standard transitions */
.transition-fast {
  transition: all 0.15s ease;
}

.transition-normal {
  transition: all 0.2s ease;
}

.transition-slow {
  transition: all 0.3s ease;
}

/* Hover animations */
.hover-lift:hover {
  transform: translateY(-2px);
}

.hover-glow:hover {
  box-shadow: var(--shadow-glow);
}

.hover-scale:hover {
  transform: scale(1.02);
}
```

### Loading Animations
```css
.scan-icon.rotating {
  animation: rotate 2s linear infinite;
  will-change: transform;
}

.status-dot {
  animation: pulse 2s infinite;
}

.progress-bar {
  overflow: hidden;
  border-radius: 8px;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--accent-green) 0%, var(--accent-teal) 100%);
  transition: width 0.3s ease;
}
```

---

## 📱 Responsive Design

### Breakpoint System
```css
/* Breakpoints */
@media (max-width: 1200px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
  
  .content-body {
    padding: 20px;
  }
}

@media (max-width: 768px) {
  .sidebar {
    width: 240px;
  }
  
  .metric-cards {
    grid-template-columns: 1fr;
  }
  
  .content-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }
  
  .action-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .sidebar {
    width: 100%;
    position: absolute;
    z-index: 1000;
  }
  
  .content-body {
    padding: 16px;
  }
}
```

### Responsive Typography
```css
@media (max-width: 768px) {
  .page-title h1 {
    font-size: 24px;
  }
  
  .metric-value {
    font-size: 20px;
  }
  
  .section-title {
    font-size: 16px;
  }
}
```

---

## 🏗️ CSS Architecture

### File Organization
```
styles/
├── tokens/
│   ├── colors.css      # Color system
│   ├── typography.css  # Font system
│   ├── spacing.css     # Spacing scale
│   └── shadows.css     # Shadow system
├── components/
│   ├── navigation.css  # Sidebar, nav items
│   ├── cards.css       # All card components
│   ├── buttons.css     # Button variants
│   ├── forms.css       # Form elements
│   └── modals.css      # Modal system
├── layouts/
│   ├── grid.css        # Grid systems
│   ├── flexbox.css     # Flex utilities
│   └── responsive.css  # Responsive design
└── style.css           # Main stylesheet
```

### CSS Methodology

#### BEM-Inspired Naming
```css
/* Block */
.metric-card { }

/* Element */
.metric-card__icon { }
.metric-card__content { }
.metric-card__value { }

/* Modifier */
.metric-card--secure { }
.metric-card--danger { }

/* State */
.metric-card.is-loading { }
.metric-card.is-active { }
```

#### Component Prefixes
```css
/* Layout components */
.l-sidebar { }
.l-main-content { }

/* UI components */
.c-button { }
.c-card { }
.c-modal { }

/* Utility classes */
.u-text-center { }
.u-margin-bottom { }
.u-hidden { }
```

### CSS Custom Properties Usage

#### Dynamic Theming
```css
.theme-dark {
  --bg-primary: #0d1421;
  --text-primary: #ffffff;
}

.theme-light {
  --bg-primary: #ffffff;
  --text-primary: #1a1a1a;
}

/* Components automatically adapt */
.metric-card {
  background-color: var(--bg-primary);
  color: var(--text-primary);
}
```

#### Component Customization
```css
.metric-card {
  --card-padding: var(--space-lg);
  --card-radius: 12px;
  --card-shadow: var(--shadow-sm);
  
  padding: var(--card-padding);
  border-radius: var(--card-radius);
  box-shadow: var(--card-shadow);
}

/* Override for specific instances */
.metric-card.large {
  --card-padding: var(--space-xl);
  --card-shadow: var(--shadow-md);
}
```

---

## 🎨 Design Guidelines

### Visual Hierarchy
1. **Primary Actions**: Accent green with glow effects
2. **Secondary Actions**: Subtle borders with hover states
3. **Information Display**: Cards with soft shadows
4. **Navigation**: Active states with accent borders
5. **Status Indicators**: Color-coded with animations

### Consistency Rules
- **Spacing**: Use spacing scale tokens consistently
- **Colors**: Always use CSS custom properties  
- **Shadows**: Apply appropriate shadow level for element hierarchy
- **Transitions**: Use consistent timing and easing
- **Typography**: Follow established scale and weights

### Accessibility Considerations
- **High Contrast**: Ensure adequate contrast ratios
- **Focus States**: Visible focus indicators for keyboard navigation
- **Animation**: Respect `prefers-reduced-motion`
- **Color**: Don't rely solely on color for information

---

*This styling system creates a cohesive, professional, and maintainable design for enterprise security software.* 🎨