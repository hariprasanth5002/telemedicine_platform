import React from 'react';
import { TextField } from '@mui/material';
import { Controller } from 'react-hook-form';

const FormInput = ({ name, control, label, type = 'text', rules = {}, ...props }) => {
    return (
        <Controller
            name={name}
            control={control}
            rules={rules}
            render={({ field, fieldState: { error } }) => (
                <TextField
                    {...field}
                    {...props}
                    fullWidth
                    label={label}
                    type={type}
                    error={!!error}
                    helperText={error?.message}
                    variant="outlined"
                    margin="normal"
                    InputLabelProps={type === 'date' ? { shrink: true } : {}}
                />
            )}
        />
    );
};

export default FormInput;
