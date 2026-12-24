# Notes

Your list is ready to import. The 113 rows came down to 98 customers.

- **Duplicates:** matched on email. The newest row wins, and its blank cells were filled from the most recent older row with a usable value.
- **Formats:** phones, postal codes, dates and emails follow your brief. Slash dates were read as day first.
- **For you to look at:** 9 values can't be right. They are blank or filled from an older row in `clean.csv`, and listed in `review.csv`.
- **Change log:** `changes.csv` has 275 lines, including cells where only a space was removed.

To run it again: `node clean.mjs <folder with your files> <output folder>`.
