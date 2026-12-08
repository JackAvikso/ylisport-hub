export function lodgingRoomName(room: {
  roomNumber: string;
  largeRoomNote?: boolean;
}) {
  return `Tuba ${room.roomNumber}${room.largeRoomNote ? " L" : ""}`;
}

export function lodgingUnitName(name: string) {
  switch (name) {
    case "Maja 1":
      return "Maja 1 (Sportland)";
    case "Maja 2":
      return "Maja 2 (Tartu Ülikool)";
    default:
      return name;
  }
}
