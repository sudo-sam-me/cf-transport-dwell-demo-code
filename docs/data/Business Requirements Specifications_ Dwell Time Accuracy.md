# **Business Requirements Specifications:  Dwell Time Accuracy**

## **1\. General Information**

### **1.1 Abbreviations**

* **DT**: Dwell Time  
* **JIT**: Just In Time  
* **BU**: Business Unit  
* **RD**: Regional Director  
* **GPS**: Global Positioning System

### **1.2 Glossary**

* **Dwell Time**: Total time a delivery vehicle spends at a store, from arrival at the dock to departure.  
* **Structural Deviation**: A recurring delay defined by configurable parameters (initially \>15 min delay for \>50% of monthly deliveries).  
* **Punctual Deviation**: A non-recurring delay that does not meet the structural threshold.  
* **Service Time Class**: A store-level master data attribute defining specific unloading characteristics and variable time constants.

## **2\. Overall Concept**

### **2.1 Situation**

Carrefour Belgium aims to achieve service level objectives for “JIT in store.” This project focuses on a monitoring and remediation tool to bridge the gap between planned and real unloading Dwell Time in the stores. The goal is to identify root causes and validate the cost-benefit of planning adaptations before they are implemented in production.

### **2.2 Overall Flows**

Data from TMS Jost is ingested into a unified database. One Dashboard tool processes this data. The output is a web-based dashboard and a management decision-log module.

For the design of the KPI a first set of transport routes will be shared in order to simulate the future dashboard.

## **3\. Business Processes and Functionalities**

### **3.1 Data Capture & Trigger Logic**

The system must record every delivery with the following parameters:

* **Site Flag**: The list of the DC from which a route starts.  
* **Type of transported goods:** Mandatory "Fresh" or "Dry" flag per record.   
* **Flows:** those are identified in the Cmd\_code in the TMS database and are qualifying each delivery ( Promo, Regu, CCT, etc…)  
* **Start/End Trigger for Dwell Time calculation**: Arrival at Dock to Exit from Dock (Geofencing/GPS).  
* **Standard Calculation of a Dwell Time**: Planned Time \= \[Fix Setup\] \+ (\[Var. Time/Pallet\] \* \[Actual Pallet Count\]) \+ \[External Service Time\].  
* Real recorded Dwell Time: is the totalDwell Time spent for a delivery in a store, 

### **3.2 Deviation Categorization (Configurable Parameters)**

To allow for evolving business objectives, the time thresholds for categorization must be **configurable parameters**. Initial settings are:

1. **On Track**: \< Planned Dwell Time.  
2. **Slightly Above**: 1 \- 5 minutes above.  
3. **Medium**: 6 \- 10 minutes above.  
4. **High**: 11 \- 15 minutes above.  
5. **Very High (Delivery level)**: \> 15 minutes above.

In the meantime, another measure should show **the percentage of time deviation of the actual Dwell time vs the Planned Dwell time**. This measurement can be positive (if the Actual Dwell Time is above the Standard Dwell Time) or negative (if the Actual Dwell Time is below the Standard Dwell Time).

It is important to ensure that the **additional Dwell Time** (The real Dwell Time versus the standard foreseen Dwell Time) is calculated and can be summed up to further analyse the total impact of not respecting the Dwell Time by a store.

### **3.3 Store Status & "Rolling" Logic**

* **Structural Flag**: A store is identified with a "Structural Problem" if  
  \-  \>= 50% (configurable parameter) of all deliveries in the current rolling month fall into Category 5 \- Very High.  
  \- or if \>=75 % of the deliveries of the same day of the week in the current rolling month fall into Category 5 \- Very High.  
* **Rolling 3**: The dashboard must display a status based on the rolling last 10 deliveries to provide immediate visibility on emerging structural risks.  
  * Year-to-Data cumulative information  
  * Per Weekday analysis  
  * Returns/Empties present Yes/No  
  * Delivery type  
    * SAS  
    * Early (MOT)  
    * Night

### **3.4 Dashboard Views**

1. **Executive View**: Global % of stores "On Track" and total trend of structural issues.  
2. **Managerial View**: Drill-down capability by BU, Region, and Regional Director.  
3. **Operational View**: Detailed "Wall of Shame" (Top 20 stores with highest deviation).

### **3.5 Management Arbitration & Feedback Loop**

The system must include a mandatory workflow module to log the decision pattern for every store flagged as "Structural":

* **Step 1: Root Cause**: Categorize the delay (Store, Planning, Volume, or Transport).  
* **Step 2: Optimization (Parametrized)**: Selection from 3 mandatory options:  
  * **Back to standard Dwell Time**  **in store**: Focus on store process and unloading speed.  
  * **Change Delivery Windows**: Shift to a more efficient time slot to reduce congestion.  
  * **Add extra service time**: Acceptance of the current local constraints.  
* **Step 3: Cost Analysis**:  
  * The system performs a linear calculation of Extra Service Time / Pallet.  
  * **Requirement**: The system must use a **Configurable Hourly Cost Parameter** to translate this extra time into a total cost increase estimation.  
* **Step 4: Arbitration**: Regional Director/Management logs the final decision.  
  * *(Nice to have: Analyze possible integration with internal approval workflows).*  
* **Step 5: Execution**: A flag/signal is generated for the Smartour planning update.  
  * *(Nice to have: Analyze possible integration with current automated planning update processes).*

### **3.6 Post-Implementation Performance Monitoring & Reporting**

A specialized **"Value Realization Report"** is required to monitor the impact of changes made in Step 3.5:

* **Baseline**: System locks the JIT arrival rate for the 30 days prior to the update.  
* **Performance Tracking**: System monitors the JIT rate for 60 days post-change.  
* **Alerting**: Automated notification if a store shows no improvement in JIT arrival after 4 weeks of adaptation.

## **4\. General Topics**

### **4.1 Master Data**

* **Master Data Store**   
  * The store Masterdata is to find here: [Masterdata\_Stores.XLSX](https://docs.google.com/spreadsheets/d/1P4LJgr65lx-YyQKNZo3aQZyez6FPd6gj/edit?usp=sharing&ouid=101070555650769823078&rtpof=true&sd=true)  
* **Store Attributes**:   
  * Service Time Class, Fix/Variable constants, and External Service Time

| Service Time Class Reference | Fixed time (s) | Variable (s) / pal | reasoning |
| :---- | :---- | :---- | :---- |
| 1 | 480 | 90 |  |
| 2 | 600 | 180 |  |
| 3 | 480 | 45 |  |
| 4 | 600 | 90 |  |

* **Costing Master Data**:   
  * Configurable Hourly Transport Cost for ROI/Impact calculations.  
* **Accountability Matrix**:   
  * Mapping of Regional Directors to their specific Store ID scope.

### **4.2 Data Sets**

* **Export\_Routes** (daily information)  
  * Routes  [Real route data](https://drive.google.com/drive/folders/1D76f13akvJhqP9nLryP7Gyi_pANhdUNB?usp=drive_link) (Export from JOST TMS)  
  * Index [Export\_description.xlsx](https://docs.google.com/spreadsheets/d/1ZvnicXm08yvtoCPyDsutyd7iAPauhpnv/edit?usp=drive_link&ouid=101070555650769823078&rtpof=true&sd=true) (explanation of the fields).

### **4.3 Statistics and Reporting**

* **Notifications**: Web-based platform allowing users to subscribe for email alerts on their specific scope.  
* **Performance Report**: Comprehensive report comparing "Before vs. After" JIT rates against the calculated cost increase.  
* **Language**: All interfaces, reports, and documentation must be in English.