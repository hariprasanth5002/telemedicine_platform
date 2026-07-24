import React, { useState } from 'react';
import { Button, Box, Typography, FormHelperText } from '@mui/material';
import { CloudUpload as CloudUploadIcon } from '@mui/icons-material';

const FileUpload = ({ name, label, accept = "application/pdf", onChange, error, helperText }) => {
    const [fileName, setFileName] = useState('');

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setFileName(file.name);
            onChange(file);
        } else {
            setFileName('');
            onChange(null);
        }
    };

    return (
        <Box sx={{ mt: 2, mb: 1, width: '100%' }}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
                {label}
            </Typography>
            <Button
                component="label"
                variant="outlined"
                startIcon={<CloudUploadIcon />}
                fullWidth
                color={error ? "error" : "primary"}
                sx={{
                    borderStyle: 'dashed',
                    borderWidth: 2,
                    p: 2,
                    justifyContent: 'flex-start',
                    textAlign: 'left'
                }}
            >
                {fileName ? fileName : `Click to Upload (${accept})`}
                <input
                    type="file"
                    hidden
                    name={name}
                    accept={accept}
                    onChange={handleFileChange}
                />
            </Button>
            {error && <FormHelperText error>{helperText}</FormHelperText>}
        </Box>
    );
};

export default FileUpload;
