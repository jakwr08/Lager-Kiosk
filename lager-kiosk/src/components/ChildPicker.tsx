import { useEffect, useState } from "react";
import { Autocomplete, TextField } from "@mui/material";

export type ChildOption = {
  child_id: string;
  first_name: string;
  last_name: string;
  balance_cents: number;
};

const ChildPicker = ({
  value,
  onChange
}: {
  value: ChildOption | null;
  onChange: (child: ChildOption | null) => void;
}) => {
  const [options, setOptions] = useState<ChildOption[]>([]);

  useEffect(() => {
    window.api.children.list().then(setOptions);
  }, []);

  return (
    <Autocomplete
      value={value}
      onChange={(_, newValue) => onChange(newValue)}
      options={options}
      getOptionLabel={(option) => `${option.first_name} ${option.last_name}`}
      renderInput={(params) => <TextField {...params} label="Kind auswählen" />}
    />
  );
};

export default ChildPicker;
