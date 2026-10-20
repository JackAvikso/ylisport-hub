export function lodgingRoomName(room: {
  roomNumber: string;
  largeRoomNote?: boolean;
}) {
  return `Tuba ${room.roomNumber}${room.largeRoomNote ? " L" : ""}`;
}
