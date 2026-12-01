export const getFormValue = (
  formData: FormData,
  name: string,
  fallback = "None"
) => {
  const value = formData.get(name);

  return value === null || value instanceof File || value === ""
    ? fallback
    : value;
};

export const getFormValues = (formData: FormData, name: string) =>
  formData
    .getAll(name)
    .filter((value): value is string => !(value instanceof File));
