---
title: "Calendar"
description: "The days, months and value of a calendar, in the calendar system of a locale."
---

The primitive holds the value and the month on screen, and lays the days out in weeks. It counts with `Intl`, so it needs no date library for the Persian and other calendars.

Use the styled [Calendar](/docs/native/components/calendar) for Erbium’s design.

## Anatomy

```tsx
import { Calendar } from "@erbium-ui/react-native/calendar";
import { Text, View } from "react-native";

<Calendar.Root>
  <Calendar.Previous />
  <Calendar.Caption />
  <Calendar.Next />

  <Calendar.Weekdays>
    {(name, date) => <Text key={date.getDay()}>{name}</Text>}
  </Calendar.Weekdays>
  <Calendar.Weeks>
    {(days) => (
      <View key={days[0].getTime()}>
        {days.map((date) => (
          <Calendar.Day date={date} key={date.getTime()}>
            <Calendar.DayText />
            <Calendar.TodayMark />
          </Calendar.Day>
        ))}
      </View>
    )}
  </Calendar.Weeks>
</Calendar.Root>;
```

`Calendar.Day` passes its state to `className` and `style`: `selected`, `disabled`, `outside`, `today`, and `range` with `start`, `middle`, `end`, `single` or `none`.

## Jump to a month

`useCalendarMonths` returns the months of the year on screen, `getYears` for the years within `startMonth` and `endMonth`, and `setMonth` to show one.
