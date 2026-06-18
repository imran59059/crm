---
version: alpha
name: Wazo CRM Design System
description: A modern, premium Multi-Tenant B2B SaaS CRM design system featuring a sleek slate-teal base, dual-mode layout, and neon teal interactive accents.
colors:
  # Base Scheme (Default Dark Mode)
  dark-background: "#0b1619"
  dark-foreground: "#f1f5f7"
  dark-primary: "#226774"
  dark-primary-foreground: "#eff3f5"
  dark-secondary: "#223a3f"
  dark-secondary-foreground: "#f1f5f7"
  dark-accent: "#0fa8c0"
  dark-accent-foreground: "#0b1619"
  dark-muted: "#1a2a2d"
  dark-muted-foreground: "#a0b9bf"
  dark-border: "#263f45"
  dark-input: "#1d3237"
  dark-card: "#132023"
  dark-popover: "#101e21"
  dark-ring: "#0fa8c0"

  # Light Mode Scheme
  light-background: "#f8fafb"
  light-foreground: "#1a2d31"
  light-primary: "#15353c"
  light-primary-foreground: "#fafbfc"
  light-secondary: "#dbe7eb"
  light-secondary-foreground: "#1a2d31"
  light-accent: "#144d56"
  light-accent-foreground: "#fafbfc"
  light-muted: "#f1f5f7"
  light-muted-foreground: "#799197"
  light-border: "#e0e6e8"
  light-input: "#fafbfc"
  light-card: "#fafbfc"
  light-popover: "#fafbfc"
  light-ring: "#144d56"

  # Shared Semantic Colors
  destructive: "#e13838"
  destructive-foreground: "#ffffff"
  chart-1: "#226774"
  chart-2: "#2da4b8"
  chart-3: "#1a2d31"
  chart-4: "#a0b9bf"
  chart-5: "#e13838"

typography:
  fontFamily: "Geist, system-ui, sans-serif"
  fontMono: "Geist Mono, Courier New, monospace"
  fontSize:
    xs: "0.75rem"
    sm: "0.875rem"
    base: "1rem"
    lg: "1.125rem"
    xl: "1.25rem"
    h1: "2.25rem"
    h2: "1.875rem"
    h3: "1.5rem"
  fontWeight:
    light: "300"
    normal: "400"
    medium: "500"
    semibold: "600"
    bold: "700"
    black: "900"

spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"

rounded:
  sm: "8px"
  md: "10px"
  lg: "12px"
  xl: "16px"
---

# Wazo CRM Design System

This document outlines the visual identity, component architectures, and user experience patterns of the **Wazo CRM** SaaS application. Pair this file with AI coding agents to ensure generated components match the application's aesthetic, layout structures, and visual consistency.

---

## 1. Overview

**Wazo CRM** utilizes a premium **Modern Teal / Dark Depth** visual direction. 

- **Aesthetic Tone:** Sleek, high-contrast, professional developer-tool feel, using dark-teal base structures and high-visibility neon accents.
- **Surface Strategy:** Layered depth cards using nested backgrounds to clearly separate dashboard modules, lead cards, and table layouts.
- **Focus Areas:** Fast-scrolling data density, premium custom drawer sheets, high-contrast typography, and smooth micro-animations.

---

## 2. Colors

The color palette is built using two distinct visual schemes (Light and Dark) that revolve around a teal-slate base.

### Dark Mode (Default)
The dark palette uses deep `#0b1619` slate-teal as its canvas, with vibrant neon teal (`#0fa8c0`) accents for high contrast and interactive feedback.
- **Background (`#0b1619`):** Deep charcoal-teal canvas.
- **Foreground (`#f1f5f7`):** Off-white, soft text for high legibility without eye strain.
- **Accent/Glow (`#0fa8c0`):** Neon teal interactive color for focus rings, hover outlines, active state indicators, and primary links.
- **Card Surfaces (`#132023`):** Slightly lighter slate color to lift cards above the core canvas.

### Light Mode
The light palette shifts to a soft, button-focused `#f8fafb` blue-tinted cool gray background, combined with rich, deep-slate (`#1a2d31`) text.
- **Background (`#f8fafb`):** Clean, refreshing cool gray with a hint of blue.
- **Foreground (`#1a2d31`):** Deep navy-teal text providing sharp contrast.
- **Primary Action (`#15353c`):** Dark ink-teal for high-visibility buttons and core headlines.
- **Secondary Surfaces (`#dbe7eb`):** Light teal-tinted gray for borders, inactive panels, and backgrounds.

---

## 3. Typography

Wazo CRM uses **Geist** for sans-serif components and **Geist Mono** for numeric tables and technical indicators (IDs, currency, counts).

### Type Hierarchy
- **Title H1 (`2.25rem` / `bold`):** Reserved for page headers and overview statistics.
- **Title H2 (`1.875rem` / `semibold`):** Section groups, pipeline headers, and modal headings.
- **Title H3 (`1.5rem` / `medium`):** Card titles, list headers, and widget headlines.
- **Body Base (`1.0rem` / `normal`):** Description prose, email sequence notes, and log messages.
- **Body SM (`0.875rem` / `normal`):** Primary font size for table contents, input fields, dropdown menus, and list items.
- **Label XS (`0.75rem` / `black` / `uppercase`):** Used for metadata tags, badges, status labels, and tracking details.

---

## 4. Layout

Layouts must adhere to a clean, structural grid system optimized for high data density.

### Core Structure
- **Sidebar Navigation:** Fixed `256px` width, containing main routes (Dashboard, Leads, Pipelines, Campaigns, Settings). In dark mode, it takes `--sidebar` (`#14292e`) with active items highlighted in `--sidebar-accent` (`#323a3f`).
- **Main Workspace:** Flexible flexbox-based layouts with padding (`spacing.lg` / `24px`) around card containers.
- **Table Density:** 12px vertical padding on rows, ensuring maximum data rows fit on a standard 1080p viewport.

### Sliding Drawer System
Instead of basic modal overlays, extensive detail panels (e.g. Lead details, Activity timelines) must slide from the right side.
- **Sizing:** `xl` (approx. `640px` width) or `full` (full viewport width) for advanced analytics.
- **Pagination Header:** Includes a quick paging selector (e.g. "Lead 1 of 12" with Left/Right navigation keys) to maintain continuous workflow.

---

## 5. Elevation

Visual depth is driven by clean borders rather than heavy blur shadows, maintaining a modern flat UI look.

- **Flat Borders:** Card edges utilize a solid `1px` border of `--border` (`#263f45` dark, `#e0e6e8` light) to isolate layers.
- **Dropdowns & Popovers:** Take elevation level `2` (`shadow-lg`) with background `--popover` to overlay main contents cleanly.
- **Focus Rings:** Active inputs must use a `2px` focus outline of `--ring` (`#0fa8c0` dark, `#144d56` light) with `offset-background` to elevate the input field.

---

## 6. Shapes

Elements follow a medium border-radius structure, balancing soft edges with rigid layouts.

- **Primary Radius (`12px` / `0.75rem`):** Applied to dashboards, cards, slide-in sheets, and large widgets.
- **Secondary Radius (`10px` / `0.625rem`):** Form inputs, buttons, search bars, and dropdown menus.
- **Badge Radius (`8px` / `0.5rem`):** Badges, tiny tag widgets, avatar containers, and color markers.

---

## 7. Components

### Buttons
- **Primary:** Filled with `--primary` and text `--primary-foreground`. Dynamic transitions for hover: background shifts slightly lighter with a subtle scale click active state.
- **Secondary:** Transparent with `--border` outline and `--muted` hover transition.
- **Destructive:** Bright crimson (`#e13838`) background for deleting resources.

### Badges & Quality Scores
Lead quality tags use semantic styling:
- **Hot Lead:** Soft transparent red background with solid red text (`bg-red-500/10 text-red-600 border-red-500/20`).
- **Warm Lead:** Soft transparent yellow background with solid yellow text (`bg-yellow-500/10 text-yellow-600 border-yellow-500/20`).
- **Cold Lead:** Soft transparent blue background with solid blue text (`bg-blue-500/10 text-blue-600 border-blue-500/20`).

---

## 8. Do's and Don'ts

### Do's
- **Do** use `Geist Mono` for financial metrics, conversion percentages, timestamps, and database IDs.
- **Do** implement a background cache invalidate in React Query rather than forcing a UI flash reload.
- **Do** check specific custom user overrides (`user_custom_permissions`) alongside default Roles when evaluating action buttons.
- **Do** style transition states (hover, focus, disable) with smooth durations (e.g. `transition-all duration-200`).

### Don'ts
- **Don't** use standard native select dropdowns; always wrap menus in clean Radix UI select components.
- **Don't** use generic colors (like basic primary blue or stark red/green). Always reference the design system token variables (`--accent`, `--muted-foreground`).
- **Don't** overflow text inside table cells. Always truncate long emails or company names with `truncate` and provide full tooltip overlays.
