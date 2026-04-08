# OAI

## Prosera Dwell Time Accuracy POC

### Single-Page Operational Dashboard

## 1. Purpose

This document defines the initial Objectives, Actors, and Intent for a single-page proof of concept focused on **Dwell Time Accuracy**.

The POC is designed to help **Operations Managers** quickly identify the worst-performing locations, understand the likely causes of dwell deviation, measure operational impact through time-based metrics, and capture corrective actions. It also gives **Store Managers** visibility into their location’s ranking, controllable deviations, and action logging.

This is a **single-page operational POC**, not a full production system. The main focus is operational triage, structural deviation detection, root-cause analysis, and close-the-loop action capture.

---

# 2. Objectives

## Primary Objectives

### Objective 1

Provide a **Wall of Shame** view that force-ranks locations from worst to best based on dwell deviation severity and operational impact.

### Objective 2

Show the difference between **Act. Standard** and **Act. Real** clearly so users can immediately understand where actual dwell time exceeds expected dwell time.

### Objective 3

Automatically classify each delivery event into deviation categories so users can quickly identify severity:

* On Track
* Slightly Above
* Medium
* High
* Critical

Note: **Critical** is the UI label replacing **Very High** from the business requirements.

### Objective 4

Automatically identify **structural deviation** locations using business rule thresholds so users can distinguish persistent problems from isolated events.

### Objective 5

Allow Operations Managers to analyze likely root causes using operational dimensions such as:

* location
* route/trip
* weekday
* timeslot
* region/depot
* brand
* event type
* delivery code / flow type
* truck asset
* truck type
* trailer
* editor / logistics partner
* unit

### Objective 6

Quantify operational impact using:

* deviation minutes
* deviation percentage
* critical count
* percent critical
* total lost minutes
* total lost hours

### Objective 7

Allow Operations Managers to accept, reject, or modify a flagged deviation or issue in order to close the loop.

### Objective 8

Allow Store Managers to view their location’s ranking, understand which deviations are under their control, and submit corrective actions taken.

---

# 3. Actors

## Actor 1: Prosera App

### Role

The Prosera App is the system actor that transforms raw transport and store-stop data into a simple operational view for analysis and action.

### Optimizes for

* displaying accurate and actionable analysis
* highlighting the worst issues first
* making the situation understandable at a glance
* enabling drill-down into likely root causes
* supporting action capture on the same page

### Minimizes / Avoids

* cluttered dashboards
* disconnected metrics with no narrative
* too much low-value information
* forcing users to navigate through multiple screens to understand an issue
* analysis without an action path

### Winning Signal

A user can open the page, identify the worst locations in seconds, understand why they are problematic, see the operational impact, and record a response.

---

## Actor 2: Operations Manager

### Role

The Operations Manager is the primary user of the POC and is responsible for identifying, prioritizing, and responding to dwell-time issues across the network.

### Optimizes for

* quickly seeing the worst-performing locations
* identifying dwell deviations versus baseline
* understanding where structural issues exist
* performing Pareto-style analysis to find likely causes
* prioritizing corrective actions based on time lost and severity
* closing the loop on flagged issues

### Minimizes / Avoids

* wasting time searching for information
* manually stitching together multiple reports
* unclear prioritization
* lack of clarity on the likely root cause
* spending effort on low-impact issues

### Winning Signal

The Operations Manager can rank problem locations, isolate likely drivers, decide what matters most, and record an action from a single screen.

---

## Actor 3: Store Manager

### Role

The Store Manager is a secondary user who needs to understand their own location’s performance and provide responses to issues they can influence.

### Optimizes for

* knowing their location’s ranking
* understanding the operational impact of dwell deviation
* identifying deviations that are under store control
* logging corrective actions taken to reduce dwell time

### Minimizes / Avoids

* being shown broad network analytics without relevance
* being blamed without actionable context
* unclear ownership of issues
* not knowing what actions are expected

### Winning Signal

The Store Manager can see what is wrong at their location, understand what they can change, and submit a response in a simple workflow.

---

# 4. Intent

## Intent of the Prosera App

Turn raw route-event data into a simple operational story:

* which locations are worst
* how much they are deviating
* whether the issue is structural
* what the likely drivers are
* what the operational impact is
* what action should be taken

## Intent of the Operations Manager

Use the application to prioritize the worst locations, understand why dwell is deviating, focus on the highest-impact problems, and take or assign corrective action quickly.

## Intent of the Store Manager

Use the application to understand local dwell issues, focus on controllable deviations, and record actions taken to reduce dwell time.

---

# 5. POC Scope

## In Scope

* single-page dashboard
* Wall of Shame ranking
* trip/event-level deviation visibility
* location-level structural deviation flagging
* monthly and same-weekday structural logic
* root-cause drill-down / slicing
* lost minutes and lost hours
* manager response / action logging
* store-manager response capture

## Out of Scope for This POC

* executive dashboard
* regional director arbitration workflow
* automated Smartour updates
* subscription notifications
* post-change value realization reporting
* financial impact / Euro-cost reporting
* full production workflow orchestration

---

# 6. Business Grain

## Base Grain

The base data grain is a **delivery/store-stop event row**.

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

## Aggregated Grains Used in the POC

### Event-Level Grain

Used for:

* planned vs actual dwell analysis
* deviation calculation
* deviation categorization

### Monthly Location Grain

Used for:

* trip count
* critical count
* percent critical
* monthly structural deviation flag
* reason context

### Same-Weekday Location Grain

Used for:

* weekday trip count
* weekday critical count
* weekday percent critical
* weekday structural rule detection
* reason context

Note: the UI can use the term **Location** if there is ambiguity between store and depot naming.

---

# 7. Core Measures and Logic

## Core Calculation

**Deviation = Act. Real - Act. Standard**

## Deviation Categories

Deviation categorization follows the business requirements for section 3.2, except that **Very High** is renamed to **Critical** in the UI.

* On Track
* Slightly Above
* Medium
* High
* Critical

## Critical Rule

A delivery event is considered **Critical** when it falls into the highest deviation category as defined by the business rules.

## Structural Logic

Business Requirements section 3.3 is the source of truth.

### Monthly Structural Rule

A location is structurally flagged when:

**Percent Critical >= 50% of total monthly trips**

### Same-Weekday Structural Rule

A location is structurally flagged when:

**Percent Critical >= 75% of trips for the same weekday**

### Overall Structural Rule

A location is structural when either of these is true:

* monthly structural rule is true
* same-weekday structural rule is true

## Reason Context

The application should explain why the location was flagged using a readable reason context, for example:

* Critical deviations >= 50% of total Monthly Trips
* Critical deviations >= 75% of Weekday Trips
* Critical deviations >= 50% of total Monthly Trips AND Critical deviations >= 75% of Weekday Trips

## Operational Impact Metrics for the POC

The POC should quantify impact using:

* deviation minutes
* deviation percentage
* total lost minutes
* total lost hours
* critical count
* percent critical
* structural deviation status

Financial impact is out of scope for this POC until reliable cost inputs are available.

---

# 8. Operational Questions the POC Must Answer

The page should help answer these questions quickly:

## For Operations Managers

* Which locations are worst right now?
* Which locations are structurally problematic?
* How far are actual dwell times from standard?
* Which dimensions are most associated with the deviation?
* What is the total time lost?
* What action should be taken?
* Has the issue been accepted, rejected, modified, or assigned?

## For Store Managers

* What is my location’s rank?
* What is the operational impact of my dwell deviation?
* Which deviations are under my control?
* What action should I take?
* What actions have already been logged?

---

# 9. UX Intent for the Single-Page POC

The page should have two functional layers:

## Top Layer

A ranked Wall of Shame summary showing:

* location
* trip count
* critical count
* percent critical
* structural flag
* total lost minutes or hours
* reason context

## Detail Layer

When a location is selected, show:

* trip/event-level detail
* deviation category breakdown
* same-weekday structural pattern
* root-cause slices
* likely drivers
* store-manager / operations-manager action capture

The page should feel operational, fast, and obvious rather than analytical-heavy or presentation-heavy.

---

# 10. Assumptions

* This POC is **operations-manager first**.
* Store-manager interaction is embedded within the same page or same flow.
* The business requirements document overrides spreadsheet inconsistencies.
* Structural logic uses **>=** thresholds.
* Deviation categorization retains the existing business ranges.
* The UI label **Critical** replaces **Very High**.
* Not all raw event types may be equally relevant for dwell KPI logic; event filtering should remain explicit and configurable if needed.
* Financial impact is not included in the POC because reliable cost inputs are not yet available.

---

# 11. Success Criteria for the POC

The POC is successful if:

* the worst locations are obvious within seconds
* structural problems are clearly differentiated from one-off issues
* the user can explain why a location is problematic
* the user can quantify time-based operational impact
* the user can record a corrective response without leaving the page