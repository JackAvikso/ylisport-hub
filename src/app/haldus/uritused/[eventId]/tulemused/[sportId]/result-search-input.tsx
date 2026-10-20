type Props = {
  value: string;
  onChange: (value: string) => void;
};

export function ResultSearchInput({ value, onChange }: Props) {
  return (
    <input
      aria-label="Otsi tulemust"
      placeholder="Otsi ID, nime, kõrgkooli või võistkonna nime"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
