export function createYearChangeHandler(onChange: (year: string) => void) {
  let previousYear: string | undefined;
  return (year: string) => {
    if (year === previousYear) return;
    previousYear = year;
    onChange(year);
  };
}
