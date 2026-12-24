---
title: "Calendar"
description: "Pick a day, several days or a range from a month."
---

Set `mode` to `multiple` or `range` to pick more than one day. The value is a `Date`, a list of them, or an object with `from` and `to`; it is `null` while a single day or a range is empty.

The `locale` decides the names, the digits, the first day of the week and the calendar, so `fa-IR` shows the Persian one. Set `calendar` or `weekStartsOn` to choose another. Dates are always `Date` objects at midnight, whatever the calendar.

To jump to a year, as for a date of birth, set `captionLayout="dropdown"` with a `startMonth` and an `endMonth`. To disable days, pass a function as `disabled`.
