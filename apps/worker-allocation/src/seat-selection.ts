export function findAvailableSeat(
  capacity: number,
  allocatedSeatNumbers: number[]
): number | null {
  if (capacity <= 0 || allocatedSeatNumbers.length >= capacity) {
    return null;
  }

  const occupied = new Set(allocatedSeatNumbers);

  for (let seat = 1; seat <= capacity; seat++) {
    if (!occupied.has(seat)) {
      return seat;
    }
  }

  return null;
}
