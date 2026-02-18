# Test Content for Email Dog AI

Here are two scenarios you can copy and paste into the Settings Chat to test the "Contextual Analysis" feature.

## Scenario 1: The Freelance Graphic Designer
**Prompt:** "Analyze this job description and update my settings."

**Paste this text:**
> I am a Freelance Graphic Designer.
> My urgent emails usually come from "clients" like "Adobe" or "Figma".
> Keys words that scare me are "Revision", "Deadline", "Final_v2", and "Overdue".
> I don't care about "LinkedIn" notifications or "Dribbble" digests.
> Please set my critical color to Red and my low color to Blue.

**Expected Result:**
- Adds `Revision`, `Deadline`, `Final_v2`, `Overdue` to Critical Keywords.
- Adds `LinkedIn`, `Dribbble` to Low Keywords.
- Updates Colors: Critical=#FF0000, Low=#0000FF.

---

## Scenario 2: The Real Estate Agent
**Prompt:** "I am a real estate agent, please configure my email sorter."

**Paste this text:**
> Role: Senior Real Estate Agent
> Focusing on: High-end residential sales.
> Urgent signals: "New Listing", "Offer Received", "Closing Date", "Inspection Report".
> VIP contacts: "broker@agency.com", "top_client@gmail.com".
> Blocked: "spammer@leads4u.com".
> Low priority: "Zillow Alerts", "Open House Weekly".

**Expected Result:**
- Adds `New Listing`, `Offer Received`, `Closing Date` to Critical Keywords.
- Adds `broker@agency.com` to VIP Senders.
- Adds `spammer@leads4u.com` to Blocked Senders.
