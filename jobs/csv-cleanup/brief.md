# Clean up my customer list

**Budget:** $60, paid when I'm happy with the work

I run a small garden supply shop. My customer list has grown messy over the years and I want to move
it into a new mailing tool. There are two files:

- `customers.csv`: the main list
- `late-additions.csv`: sign-ups from our spring market that never made it into the main list. Some
  of these people were already customers.

What I need back:

1. **One row per customer, from both files together.** Two rows are the same person when the email is
   the same, ignoring capitals and spaces around it. Keep the row with the newest `last_updated`,
   including its `customer_id`. Rows with no email are never duplicates.
2. **Don't lose information when you merge.** If the row you keep has a blank cell and an older row
   for the same person has a usable value, fill it in from the most recent older row that has one.
3. **Tidy formats.** Remove spaces around every value. Emails in lower case. Phones as
   `250-555-0123` (drop a leading 1 or +1). Postal codes as `V1Y 4N7`. Sign-up dates as `2024-03-09`.
   My dates with slashes are day first. Otherwise leave names, companies and cities as they are typed.
4. **Tell me what I need to look at.** If a phone, postal code or sign-up date can't be right (wrong
   number of digits, a date that doesn't exist), treat it as blank, and list it in `review.csv` with
   the columns `file,row,column,value`. List every one, even on rows you merged away.
5. **A full change log.** `changes.csv` with the columns `file,row,column,before,after`, one line for
   every cell in the final list that differs from the cell in the row you kept, even if you only
   removed a space.
6. **The final list** as `clean.csv`, same columns as mine, sorted by `customer_id`.
7. **The script you used**, as `clean.mjs`, so I can run it again with
   `node clean.mjs <folder with my files> <output folder>`. It must give exactly the three files you
   sent. Plain Node.js, nothing to install.

Row numbers are the line numbers I see in my spreadsheet, so the header is row 1.
Add a short `NOTES.md` telling me what you did.
