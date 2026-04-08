**JIRA 24**

As an operations manager, I need a "Wall of Shame" report to rank stores and regions so that I know where to focus CF's efforts to reduce dwell time and costs

Situation:

Need Wall of Shame top 20 worst performing stores top down with worst dwell time store at the top

Task  
\* login  
\* display single page with wall of shame  
\* display main body section store list, top down, worst perform stores at the top; each line item color coded; use Charlie’s vmi red, yellow, green as a template guide  
\* display at bottom of list visualization (hyperbolic)….stretch goal; show all stores related to a dc; talk with Vasantha to get model picture  
\* left nav \- no features  
\* right nav \- no features

Action  
 \* display top nav display two metrics (total excess dwell minutes for a given month and total Euro labor driver dollars spent for that month)  
\* display main section  
\*\* list of stores worst performing color coded, baseline minutes, actual minutes, excees time (delta), and excess Euros  
\*\* drill down on that store and display: (a) trend line past two months baseline versus actual, vehicle type, store type, and a mock slow print issue observed and recommendations  
\* drop down at top of main body so that user can select a specific store and see results and recommendations for that store

Results \- success looks like

\* display top two top metrics of top of screen  
\* display red and pink stores; 5 store red and 5 stores pink  
\* drill down on any user selected store displays specific issues, correlations, and recommendations (see other tickets for content in this drill down section  
\* display visualization

See CK_Dwd_0316_Routes_Q4.2024 - Wall of shame - Sam.csv. This data only provides a broad understanding of which stores belong. Combining both types of events for each store (LLD and LUL), will give you a total of deviations for that store across 3 months and per per month. Great for high level, but does not provide details

**~~JIRA 27~~**

~~As an operations manager,  I need to identify dwell deviations that exceed the baseline dwell time (linear planning model) versus actual dwell time \- DUPLICATE calculated in tix CT 46~~

**~~JIRA 28~~**

~~As an operations manager, I need to classify the deviations into categories so that I can quickly understand where my dwell deviations are by store \- DUPLICATE of tix CT 46~~

**JIRA-29**

As an operation manager, I need to perform root cause analysis by correlating deviations by store, route, days, regions, timeslots, drivers, or trailer types; note this is a Pareto analysis

**JIRA-31**

As an operation manager, I need to categorize deliveries by deviation level (on track to very high) and total weekly hours lost and total Euros related to these lost total weekly hours

**JIRA-46**

As an operations manager, I need the application to automatically classify each store into different dwell deviation categories in order to force rank each store by worst dwell time to best dwell time and related Euro costs

See deviation summary worksheet.

**JIRA-41**

As an operations manager, I need to trend and analyze root cause dwell times related to specific equipment type(size of vehicle, tractor/trailer type) correlated to store dwell time

Situation

Need to perform root cause analysis that correlates a size of vehicle to a store dwell time. Rationale: certain vehicles may always have excess dwell time due to vehicle

This is a child process of ticket [https://prosera.atlassian.net/browse/CT-46](https://prosera.atlassian.net/browse/CT-46)

 Task

\* Calculate excess delta time for red and pink stores (Vasantha already completed)  
\* Identify vehicle type associated with those red and pink stores (Vasantha already has this in the spreadsheet by store)

Action  
\* For the 10 stores, perform a count on the number of times that truck type assigned to that store is always excess. Have Vasantha calc this. Display this count for the given 2 months (each month the count) in the drill down store page. State the vehicle type (Vasantha has this). Display the vehicle type in human readable form.  
 \* Insert recommendation: slow print: operator needs to talk with store manager and Jost to determine if it is difficult backing vehicle into loading bay.

Result

\* Read a correlation pattern between a specific store type and specific vehicle type potentially causing excess dwell time and recommend talking with Jost driver and store manager to determine if vehicle type takes longer than expected to back truck into store loading area.  

**JIRA-45**

As an operations manager, I need the application to automatically flag stores where \>=75% of specific weekdays have ""very high"" deviation and the cost, in Euros, associated with a specific store"

Situation

Need to flag (on the main page (not drill down page)) each of the 10 stores have \>=75% “red” stores associated with a specific day for given month

Task

\* Calculate the number of Reds for a given store on a given weekday; have Vasantha calc this in spreadsheet  
\* Add up all the reds for that store for a given business day for that given month; have Vasantha calc this in spreadsheet  
\* Divide the number of Reds for a given store on a given day for a month divided by number of deliveries to that store for that day / month. Have Vasantha calc  
\* If result is \>=75% then flag on main page

Action

\* Display “\>=75%” in main page for that given store  
\* Display in the drill down page: \>=75%, the number of times that store hit that threshold, number of times delivery was made to that store on that day

Results

\* Surface which specific day \>=75% threshold hit for a given store on a specific day(s)

See CK_Dwd_0316_Routes_Q4.2024 - Weekday Summary - Sam.csv

**JIRA-44**

As an operations manager, I need the application to automatically flag stores where \>=50% of monthly deliveries have ""very high"" deviation and the cost, in Euros, associated with a specific store"

Situation

Need to flag (on the main page (not drill down page)) each of the 10 stores have \>=50% “red” stores associated with red monthly deliveries. Similar to ticket ct-45 but this ticket ignores specific day…it is all business day; hence a different business rule threshold relative to ticket ct45

Task

* Calculate the number of Reds for a given store for the entire month; have Vasantha calc this in spreadsheet  
* Divide the number of Reds for a given store on a given day for a month divided by number of deliveries to that store for that day / month. Have Vasantha calc  
* If result is \>=50% then flag on main page

Action

* Display “\>=50%” in main page for that given store  
* Display in the drill down page: \>50%, the number of times that store hit that threshold for a given month (regardless of business delivery day)

Results

* Surfaced a chronic issue with a store, regardless of delivery day \>=50% threshold hit for a given store for that given month.

See CK_Dwd_0316_Routes_Q4.2024 - Monthly Summary - Sam.csv

**JIRA-43**

As an operations manager, I need the ability to provide my input into the application in order to accept, reject, or modify the deviation for a store, equipment type, etc.; hence this action taken by the operation manager to ""close the loop

Situation

Operations manager and store manager need the ability to add notes reflecting actions they took to resolve their red and pink issues

Task

\* Create user input text entry box on drill down store page enabling user to input feedback related to actions taken

Action  
 \* Add a user input text entry box in the drill down box to capture operations and store manager feedback taking action

Result

Operations manager and store manager feedback displayed in the drill down page, chron order
