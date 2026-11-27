// Turns the backend's code names for property and unit types ("ApartmentBuilding", "LanewaySuite") into readable labels
// ("Apartment building", "Laneway suite"). One shared function, so every screen writes them the same way.

// Splits the code name into words at each capital letter and keeps only the first word capitalised.
// A name that is already readable ("Condo") comes out unchanged.
export function typeLabel(code: string): string {
  const words = code.replace(/([a-z0-9])([A-Z])/g, "$1 $2").trim();
  if (!words) return code;
  return words.charAt(0).toUpperCase() + words.slice(1).toLowerCase();
}
