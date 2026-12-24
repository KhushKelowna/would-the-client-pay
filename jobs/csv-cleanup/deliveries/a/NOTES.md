# Notes

I combined `customers.csv` (113 rows) and `late-additions.csv` (13 rows) into 107 customers.

- **Duplicates:** matched on email. The newest row wins, and its blank cells were filled from the most recent older row with a usable value.
- **Formats:** phones, postal codes, dates and emails follow your brief. Slash dates were read as day first.
- **For you to look at:** 11 values can't be right. They are blank or filled from an older row in `clean.csv`, and listed in `review.csv`.
- **Change log:** `changes.csv` has 274 lines. I compared every cell in the final list with your original, and every difference is in the log.

To run it again: `node clean.mjs <folder with your files> <output folder>`.
