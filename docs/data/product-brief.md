# Product Brief 

## Prosera Dwell Time Accuracy POC

### Single-Page Operational Dashboard

## 1. Product Overview

Build a **single-page web-based proof of concept** for **Dwell Time Accuracy** that helps operations users quickly identify the worst-performing locations, understand likely causes of dwell deviation, detect structural issues, and capture corrective actions.

This POC is intentionally narrow. It is **operations-manager first**, with embedded support for **store-manager response capture** on the same page.

The product should transform raw trip / delivery / store-stop data into a clear operational story:

* which locations are worst
* how much they are deviating
* whether the issue is structural
* what dimensions are likely contributing
* how much time is being lost
* what action is being taken

This is a **decision-support and action-capture interface**, not a reporting warehouse and not a presentation deck.

---

# 2. POC Goal

Create a single screen that allows an operations manager to:

1. identify the worst locations immediately
2. distinguish structural problems from one-off issues
3. drill into likely causes using operational dimensions
4. view the trip/event rows behind the problem
5. record or review corrective actions

---

# 3. Primary Users

## Primary User

**Operations Manager**

Needs to:

* see the worst locations first
* understand deviation severity
* know if the issue is structural
* find likely root causes quickly
* decide what action should be taken
* record acceptance, rejection, or modification of the issue

## Secondary User

**Store Manager**

Needs to:

* understand their location’s ranking
* see the operational impact of deviation
* understand what is under their control
* record actions taken

## System Actor

**Prosera App**

Must:

* transform raw event data into ranked operational insights
* aggregate row-level data into location-level signals
* surface structural logic clearly
* support drill-down and action capture without page switching

---

# 4. In Scope

* single-page dashboard
* Wall of Shame ranking
* event-level deviation analysis
* location-level structural deviation logic
* monthly structural logic
* same-weekday structural logic
* root-cause slicing / Pareto-style analysis
* time-based operational impact metrics
* action capture for operations manager
* action capture for store manager

---

# 5. Out of Scope

Do not build these in the POC:

* executive dashboard
* regional director workflow
* arbitration workflow outside the page
* automated Smartour updates
* notification engine
* financial / Euro-cost calculations
* value-realization / before-vs-after reporting
* multi-page workflow
* authentication / permissions complexity beyond simple mock role support
* production-grade integrations

---

# 6. Product Principles

The UI should optimize for:

* immediate readability
* obvious prioritization
* minimal clutter
* clear story from summary to detail
* actionability on the same page

The UI should avoid:

* overloading the user with too many charts
* making users hunt for key metrics
* forcing multiple clicks to understand why a location is bad
* showing analysis without a next step

---

# 7. Core Product Questions

The page must answer these questions for the operations manager:

* Which locations are worst right now?
* Which locations are structurally problematic?
* How far is actual dwell from standard?
* What is the severity category?
* What dimensions are most associated with the problem?
* How much total time is being lost?
* What action has been taken or should be taken?

The page must answer these questions for the store manager:

* What is my location’s current ranking?
* What deviations are likely under my control?
* What is the time impact?
* What actions have already been logged?
* What response do I need to enter?

---

# 8. Data Grain

## Base Grain

The base grain is a **delivery/store-stop event row**.

Each row may include fields such as:

* Trip
* Order
* Sequence
* Event
* Client
* Code
* Pieces
* Unit
* Depot
* Brand
* Truck
* Editor
* Type
* Trailer
* LBR
* Arrival Time
* Departure Time
* KM
* KM Real
* Cond. Standard
* Cond. Real
* Act. Standard
* Act. Real
* Deviation
* Deviation Category

## Aggregated Grains

### A. Event-Level Grain

Used for:

* row-level deviation calculation
* row-level categorization
* trip/event detail drill-down

### B. Monthly Location Grain

Used for:

* monthly trip count
* monthly critical count
* monthly percent critical
* monthly structural flag

### C. Same-Weekday Location Grain

Used for:

* weekday trip count
* weekday critical count
* weekday percent critical
* same-weekday structural flag

Use the generic term **Location** in the UI unless the business explicitly wants either “Store” or “Depot.”

---

# 9. Core Business Logic

## 9.1 Core Deviation Formula

**Deviation = Act. Real - Act. Standard**

## 9.2 Deviation Categories

Use the BRD section 3.2 ranges exactly, except rename **Very High** to **Critical** in the UI.

Categories:

* On Track
* Slightly Above
* Medium
* High
* Critical

## 9.3 Critical Category

A row is considered **Critical** when it falls into the highest deviation category.

## 9.4 Structural Logic

Use the BRD as the source of truth, even if spreadsheet examples contain errors.

### Monthly Structural Rule

A location is structurally flagged when:

**Percent Critical >= 50% of total monthly trips**

### Same-Weekday Structural Rule

A location is structurally flagged when:

**Percent Critical >= 75% of trips for the same weekday**

### Overall Structural Rule

A location is structural when either is true:

* monthly structural rule
* same-weekday structural rule

## 9.5 Reason Context

Generate readable explanation text based on which structural rule fired.

Examples:

* Critical deviations >= 50% of total Monthly Trips
* Critical deviations >= 75% of Weekday Trips
* Critical deviations >= 50% of total Monthly Trips AND Critical deviations >= 75% of Weekday Trips

---

# 10. Core Metrics

The POC should support these metrics:

* Act. Standard
* Act. Real
* Deviation
* Deviation %
* Deviation Category
* Trip Count
* Critical Count
* Percent Critical
* Total Lost Minutes
* Total Lost Hours
* Structural Flag
* Reason Context

Do **not** include Euro cost.

---

# 11. Required Dimensions for Analysis

The root-cause layer should allow slicing and grouping by:

* Location
* Trip
* Order
* Sequence
* Event
* Code
* Unit
* Depot
* Brand
* Truck
* Type
* Trailer
* Editor
* LBR
* Weekday
* Time of day / timeslot

These dimensions should support quick pattern recognition, not deep BI exploration.

---

# 12. Information Architecture

The page should have **two major layers**:

## Layer 1: Summary / Triage Layer

This is the top part of the page.

Purpose:

* show the worst locations first
* highlight structural risk
* support fast prioritization

## Layer 2: Detail / Root Cause / Action Layer

This appears when a location is selected.

Purpose:

* explain why the location is bad
* show underlying event rows
* surface patterns
* support action capture

---

# 13. Recommended Page Layout

## A. Header

Keep simple.

Include:

* page title
* optional date range
* optional small status/context text

Do not overload header with filters.

## B. Summary Strip

Show compact KPI cards for quick orientation.

Suggested metrics:

* total locations analyzed
* total structural locations
* total critical events
* total lost hours

Keep the strip concise.

## C. Wall of Shame

Primary triage table or ranked list.

This is the most important component on the page.

Each row should show:

* location
* ranking position
* trip count
* critical count
* percent critical
* structural status
* total lost minutes or hours
* reason context
* severity label / status

User should be able to click a row to load detail.

## D. Selected Location Snapshot

Shows a compact summary for the selected location.

Suggested fields:

* location name
* structural status
* percent critical
* total trips
* critical trips
* total lost time
* dominant deviation category
* reason context

## E. Root Cause / Pareto Panel

Show grouped contributors for the selected location.

Suggested views:

* by weekday
* by event
* by code
* by truck type
* by trailer
* by editor
* by brand
* by timeslot

This does not need to be a true statistical causality engine.
It can be a pattern and concentration view.

## F. Same-Weekday Structural Panel

Show weekday-level breakdown for the selected location.

Suggested columns:

* weekday
* trip count
* critical count
* percent critical
* weekday structural yes/no

## G. Event-Level Detail Table

Show the underlying event rows for the selected location.

Suggested columns:

* Trip
* Order
* Sequence
* Event
* Code
* Brand
* Truck / Type / Trailer
* Arrival Time
* Departure Time
* Act. Standard
* Act. Real
* Deviation
* Deviation Category

## H. Action / Response Panel

Allow users to record action without leaving the page.

Suggested fields:

* actor type: Operations Manager or Store Manager
* decision: Accept / Reject / Modify
* issue owner
* action taken
* comment
* status
* timestamp
* optional follow-up text

---

# 14. Ranking Logic

The Wall of Shame ranking should prioritize the worst locations first.

Recommended ranking priority:

1. Structural locations first
2. Higher percent critical first
3. Higher total lost hours next
4. Higher critical count next
5. Higher average deviation next

If ties exist, sort consistently by location name.

Keep this logic explicit in the implementation.

---

# 15. Interaction Behavior

## Selection Behavior

* Clicking a Wall of Shame row selects that location
* Selected location loads detail panels below or beside the list
* The selected state must be visually obvious

## Filter Behavior

For the POC, keep filters minimal.

Recommended filters:

* severity bucket
* structural only toggle
* weekday
* brand
* event
* code

Do not build a complex filter framework.

## Drill-Down Behavior

* summary list drives detail
* detail panels update from current selected location
* users should not navigate to another page

## Action Behavior

* action panel should support adding a response quickly
* responses should appear visibly in the selected location context
* storing can be mocked if backend is not ready

---

# 16. Suggested UI Priorities

When building the UI, prioritize:

## Priority 1

Wall of Shame clarity

## Priority 2

Selected location detail clarity

## Priority 3

Structural explanation readability

## Priority 4

Action capture usability

## Priority 5

Root-cause breakdown usefulness

Avoid overinvesting in chart polish before the ranking and detail flow work well.

---

# 17. Suggested Visual Language

The UI should feel:

* operational
* clean
* focused
* fast
* not flashy

Suggestions:

* clear severity tags
* strong row highlighting for selected location
* compact but readable tables
* restrained use of color
* obvious structural badges
* clear hierarchy between summary and detail

Avoid:

* decorative charts
* dense BI-dashboard styling
* excessive tabs
* too many competing panels

---

# 18. Data Assumptions

* BRD rules override spreadsheet inconsistencies
* Structural logic uses `>=`
* Deviation category logic follows BRD section 3.2
* “Critical” replaces “Very High” in display language
* Not all event types may be relevant for dwell KPI logic; event filtering should be explicit/configurable
* Cost data is not available and must not be inferred
* Mock datasets are acceptable for the POC

---

# 19. Edge Cases to Handle

* no structural locations in current data
* no location selected yet
* selected location has no weekday structural trigger
* selected location has no current action log
* missing fields in some event rows
* inconsistent labels in uploaded data dictionaries
* tie rankings between locations
* data exists but summary counts are zero after filtering

The UI should degrade gracefully.

---

# 20. Acceptance Criteria

The POC is successful if:

1. an operations manager can identify the worst locations within seconds
2. structural locations are clearly distinguishable from non-structural ones
3. selecting a location reveals understandable detail
4. the user can see both summary and underlying event rows
5. root-cause groupings help the user form a plausible explanation
6. the user can log a response from the same page
7. the page feels like one coherent workflow, not disconnected widgets

---

# 21. Technical Guidance for Cursor

Use this brief to build a **single responsive page** with clear separation between:

* summary ranking
* selected location snapshot
* structural breakdown
* event-level detail
* action capture

Prefer:

* simple, modular components
* reusable table and card components
* explicit derived metric helpers
* clean mock data structures
* easy-to-replace fake data layer

Do not overengineer:

* auth
* backend workflow
* notification systems
* advanced charting
* production-grade API abstractions

---

# 22. Build Order

Implement in this order:

## Phase 1

* page shell
* summary strip
* Wall of Shame list
* selected row state

## Phase 2

* selected location snapshot
* event-level detail table
* structural reason context

## Phase 3

* root-cause grouped breakdowns
* weekday structural table

## Phase 4

* action / response panel
* mock persistence / local state

## Phase 5

* polish
* labels
* empty states
* sorting and filtering cleanup

---

# 23. Non-Goals for Cursor

Do not assume:

* Euro cost exists
* every chart needs to be interactive
* every field needs a filter
* this is a full production analytics product
* this needs multiple pages
* root cause means statistically proven causation

For the POC, “root cause” means **strong operational pattern visibility**.

---

# 24. Final Product Intent

Build a single operational screen that helps a user go from:

**Which location is worst?**
to
**Why is it bad?**
to
**Is it structural?**
to
**What should be done?**
to
**What action was recorded?**

with as little friction as possible.

---

If you want, I can also generate a **Cursor implementation prompt** next, telling Cursor exactly how to build the page, component by component.
