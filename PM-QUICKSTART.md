# PROSERA FRAMEWORK - PM QUICKSTART GUIDE

## 🎯 What This Is
This is your base framework for creating prototypes using AI-assisted coding (vibe coding) in Cursor. You don't need to know how to code - just describe what you want!

---

## 📁 What You Have

### Your Base Layout (Already Built)
- **Sidebar navigation** with collapsible menu
- **Top menu bar** with search, notifications, profile
- **Main content area** where you build your prototype
- **Footer** with links

### Available Components
See `PROSERA-COMPONENTS.md` for the complete list of 25+ components you can use.

---

## 🚀 How to Start a New Prototype

### ⚠️ IMPORTANT: First-Time Setup (REQUIRED)

**If you just copied or cloned this project, you MUST do this first:**

1. Open the Cursor terminal (CTRL + ` or CMD + ` on Mac)
2. Make sure you're in the project folder (check the terminal path)
3. Run this command:
   ```bash
   npm install
   ```
   This installs all the required dependencies. **Don't skip this step!**

4. Wait for installation to complete (may take 1-2 minutes)

5. Verify it worked (optional but recommended):
   ```bash
   npm list tailwindcss
   ```
   If you see a version number, you're good to go!

**Why this matters:**
- The project files need dependencies like `tailwindcss` to work
- These aren't included when you copy/clone the folder
- Without this, you'll get errors when trying to run the project

### Step 1: Open the Project
1. Open this folder in Cursor
2. Run `npm run dev` in the terminal
3. Open http://localhost:3000 in your browser

### Step 2: Work in the Main Content Area
All your prototype work happens in `src/app/page.tsx` in the main content section (around line 313-320).

### Step 3: Use AI to Build
Press `Ctrl+K` (or `Cmd+K` on Mac) in Cursor to open the AI chat and describe what you want!

---

## 💬 Example Prompts for Vibe Coding

### Adding a Simple Component
```
Add a Card component below the welcome message with a heading "Recent Activity" 
and a list of 3 items showing user actions
```

### Creating a Form
```
Create a form with Input fields for Name and Email, a Select dropdown for 
Department, and a Button to submit. Use Card to contain it.
```

### Building a Data Table
```
Use data-table-11 to create a table showing 5 users with columns: Name, Email, 
Role, Status. Add sorting to the Name column. Include sample data.
```

### Adding a Date Picker
```
Add date-picker-02 above the table to filter results by date range
```

### Creating Button Groups
```
Use button-group-07 to create action buttons for Edit, Delete, and Share 
at the top right of the card
```

### Combining Multiple Components
```
Create a dashboard with:
- A row of 3 Cards showing stats with Badges
- A data-table-11 below showing recent orders
- A Calendar on the right side for scheduling
```

---

## ✨ Pro Tips for Better Prompts

### Be Specific
❌ Bad: "Add a table"
✅ Good: "Use data-table-11 to create a table with columns: Name, Email, Status, Actions"

### Reference the Component Guide
❌ Bad: "Add something to show dates"
✅ Good: "Add date-picker-02 to filter by date range"

### Describe the Data
❌ Bad: "Make a table"
✅ Good: "Create a table with 5 sample users, include their name, email, role (Admin/User), and a status badge"

### Break It Down
Instead of asking for everything at once, build iteratively:
1. "Create a basic card with a title"
2. "Add a table inside the card"
3. "Add sorting to the table"
4. "Add a date filter above the table"

---

## 🎨 Customizing Your Prototype

### Changing Content
Just ask! Examples:
- "Change the sidebar title to 'My Dashboard'"
- "Update the footer links to: About, Contact, Privacy"
- "Change the top menu search placeholder to 'Search projects...'"

### Modifying Components
- "Make the badges bigger"
- "Change the table to show 10 rows per page"
- "Add icons to the sidebar menu items"

### Styling
- "Make the cards have more spacing between them"
- "Change the primary color to purple"
- "Add a border to the main content area"

---

## 📚 When You Need Help

### Component Questions
Check `PROSERA-COMPONENTS.md` for the full list and examples

### Getting "Can't resolve" or Module Errors?
**This usually means dependencies aren't installed:**
1. Make sure you ran `npm install` (see Step 0 above)
2. Check that you're in the project folder in the terminal
3. Try running `npm install` again
4. If still broken, delete `node_modules` folder and `.next` folder, then run `npm install` again

### Cursor AI Not Understanding?
Try rephrasing or breaking your request into smaller steps

### Something Broken?
Ask the AI: "Fix the error in the [component name]"

### Want to See Examples?
Ask: "Show me an example of using [component name]"

---

## 🔄 Saving Your Work

### Git Workflow (If you know Git)
1. Create a new branch for your prototype: `git checkout -b prototype-name`
2. Make your changes
3. Commit: `git add . && git commit -m "Add prototype for [feature]"`
4. Push: `git push origin prototype-name`

### Simple Backup
Just copy your `src/app/page.tsx` file to save your prototype!

---

## 🎯 Your Next Steps

1. **Experiment!** Try adding a few components to get comfortable
2. **Reference the guide** - Keep `PROSERA-COMPONENTS.md` open while you work
3. **Iterate** - Build piece by piece, don't try to create everything at once
4. **Ask the AI** - Cursor's AI is smart, use it liberally!

---

## 📝 Template for New Prototypes

When starting fresh, you can ask the AI:
```
Clear the main content area and create a new prototype with:
- A heading saying "[Your Prototype Name]"
- [Describe what you want to build]

Keep the sidebar and top menu as-is.
```

**Happy prototyping! 🚀**