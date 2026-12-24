# Notes

I combined `customers.csv` (113 rows) and `late-additions.csv` (13 rows) into 107 customers.

- **Duplicates:** matched on email, ignoring capitals and spaces. The newest row for each person is the one in the final list.
- **Formats:** phones, postal codes, dates and emails follow your brief. Slash dates were read as day first.
- **For you to look at:** 11 values can't be right. They are blank in `clean.csv` and listed in `review.csv`.
- **Change log:** `changes.csv` has 288 lines, including cells where only a space was removed.

To run it again: `node clean.mjs <folder with your files> <output folder>`.
