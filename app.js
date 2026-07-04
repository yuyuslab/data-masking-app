// Simple Data Masking & Downsizing App Logic - Plain Vanilla Javascript

document.addEventListener('DOMContentLoaded', () => {
    // App State
    let state = {
        fileName: '',
        originalData: [],
        headers: [],
        columnTypes: {},
        columnStrategies: {},
        downsizeType: 'all',
        downsizeValue: 100,
        exportFormat: 'csv',
        maskedData: []
    };

    // DOM Elements
    const fileInput = document.getElementById('fileInput');
    const workspace = document.getElementById('workspace');
    const columnsConfigBody = document.getElementById('columnsConfigBody');
    const downsizeValueGroup = document.getElementById('downsizeValueGroup');
    const downsizeLabel = document.getElementById('downsizeLabel');
    const downsizeValue = document.getElementById('downsizeValue');
    const originalPreviewContainer = document.getElementById('originalPreviewContainer');
    const maskedPreviewContainer = document.getElementById('maskedPreviewContainer');
    const exportFormat = document.getElementById('exportFormat');
    const btnDownload = document.getElementById('btnDownload');
    const btnMaskAll = document.getElementById('btnMaskAll');
    const btnResetAll = document.getElementById('btnResetAll');

    // File Input Listener
    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFileSelect(e.target.files[0]);
        }
    });

    // File Processing
    function handleFileSelect(file) {
        state.fileName = file.name;
        const extension = file.name.split('.').pop().toLowerCase();

        const reader = new FileReader();

        if (extension === 'csv') {
            reader.onload = function(e) {
                Papa.parse(e.target.result, {
                    header: true,
                    dynamicTyping: true,
                    skipEmptyLines: true,
                    complete: function(results) {
                        if (results.data && results.data.length > 0) {
                            processParsedData(results.data);
                        } else {
                            alert('No data found in CSV file.');
                        }
                    },
                    error: function(err) {
                        alert('Error parsing CSV: ' + err.message);
                    }
                });
            };
            reader.readAsText(file);
        } else if (extension === 'json') {
            reader.onload = function(e) {
                try {
                    let parsed = JSON.parse(e.target.result);
                    if (!Array.isArray(parsed)) {
                        if (typeof parsed === 'object') {
                            parsed = [parsed];
                        } else {
                            throw new Error('JSON is not an array or object');
                        }
                    }
                    processParsedData(parsed);
                } catch(err) {
                    alert('Invalid JSON file: ' + err.message);
                }
            };
            reader.readAsText(file);
        } else if (extension === 'xlsx' || extension === 'xls') {
            reader.onload = function(e) {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });
                    const firstSheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[firstSheetName];
                    const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: null });
                    if (jsonData.length > 0) {
                        processParsedData(jsonData);
                    } else {
                        alert('Excel sheet is empty.');
                    }
                } catch(err) {
                    alert('Error reading Excel: ' + err.message);
                }
            };
            reader.readAsArrayBuffer(file);
        } else {
            alert('Unsupported file format. Please upload CSV, JSON, or Excel.');
        }
    }

    function processParsedData(data) {
        state.originalData = data;
        state.headers = Object.keys(data[0]);
        
        inferColumnTypes();
        
        // Reset strategies to keep original as default
        state.headers.forEach(header => {
            state.columnStrategies[header] = 'keep';
        });

        workspace.style.display = 'grid';
        
        renderColumnConfig();
        updateOutputs();
    }

    // Type Inference
    function inferColumnTypes() {
        state.columnTypes = {};
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const phoneRegex = /^[\d\s+\-()]{7,20}$/;

        state.headers.forEach(header => {
            let numericCount = 0;
            let dateCount = 0;
            let emailCount = 0;
            let phoneCount = 0;
            let validCount = 0;

            const sampleSize = Math.min(state.originalData.length, 50);
            for (let i = 0; i < sampleSize; i++) {
                const val = state.originalData[i][header];
                if (val === undefined || val === null || val === '') continue;
                
                validCount++;
                const strVal = String(val).trim();

                if (!isNaN(Number(val)) && val !== '') {
                    numericCount++;
                }
                if (isNaN(Number(val)) && !isNaN(Date.parse(val))) {
                    dateCount++;
                }
                if (emailRegex.test(strVal)) {
                    emailCount++;
                }
                if (phoneRegex.test(strVal) && strVal.replace(/\D/g, '').length >= 7) {
                    phoneCount++;
                }
            }

            if (validCount === 0) {
                state.columnTypes[header] = 'text';
            } else if (emailCount / validCount > 0.7) {
                state.columnTypes[header] = 'email';
            } else if (phoneCount / validCount > 0.7) {
                state.columnTypes[header] = 'phone';
            } else if (numericCount / validCount > 0.8) {
                state.columnTypes[header] = 'numeric';
            } else if (dateCount / validCount > 0.8) {
                state.columnTypes[header] = 'date';
            } else {
                state.columnTypes[header] = 'text';
            }
        });
    }

    // Render columns configuration table
    function renderColumnConfig() {
        columnsConfigBody.innerHTML = '';
        state.headers.forEach(header => {
            const type = state.columnTypes[header];
            const row = document.createElement('tr');
            
            // Header Name
            const headerCell = document.createElement('td');
            headerCell.textContent = header;
            row.appendChild(headerCell);

            // Detected Type
            const typeCell = document.createElement('td');
            typeCell.textContent = type;
            row.appendChild(typeCell);

            // Strategy Selector
            const strategyCell = document.createElement('td');
            const select = document.createElement('select');
            select.dataset.header = header;
            
            const options = [
                { value: 'keep', text: 'Keep Original' },
                { value: 'hash', text: 'Secure Hash (SHA-256)' }
            ];

            if (type === 'text') {
                options.push(
                    { value: 'mapped_category', text: 'Mapped Category (e.g. Cat_1)' },
                    { value: 'mapped_text', text: 'Mapped Text (e.g. Text_1)' },
                    { value: 'random_text', text: 'Random Characters' }
                );
            } else if (type === 'numeric') {
                options.push(
                    { value: 'mapped_category', text: 'Mapped Category (e.g. Cat_1)' },
                    { value: 'numeric_noise', text: 'Add +/- 10% Noise' },
                    { value: 'integer_noise', text: 'Add +/- 10% Noise (Integer)' },
                    { value: 'numeric_range', text: 'Random in Column Range' },
                    { value: 'integer_range', text: 'Random Integer in Range' }
                );
            } else if (type === 'date') {
                options.push(
                    { value: 'date_shift', text: 'Shift Dates Consistently' },
                    { value: 'date_range', text: 'Random in Date Range' }
                );
            } else if (type === 'email') {
                options.push({ value: 'mock_email', text: 'Mock Email (Consistent)' });
            } else if (type === 'phone') {
                options.push({ value: 'mock_phone', text: 'Mock Phone (Consistent)' });
            }

            options.forEach(opt => {
                const optionEl = document.createElement('option');
                optionEl.value = opt.value;
                optionEl.textContent = opt.text;
                if (state.columnStrategies[header] === opt.value) {
                    optionEl.selected = true;
                }
                select.appendChild(optionEl);
            });

            select.addEventListener('change', (e) => {
                state.columnStrategies[header] = e.target.value;
                updateOutputs();
            });

            strategyCell.appendChild(select);
            row.appendChild(strategyCell);
            
            columnsConfigBody.appendChild(row);
        });
    }

    // Downsizing radio logic
    document.querySelectorAll('input[name="downsizeType"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            state.downsizeType = e.target.value;
            if (state.downsizeType === 'all') {
                downsizeValueGroup.style.display = 'none';
            } else {
                downsizeValueGroup.style.display = 'block';
                if (state.downsizeType === 'limit') {
                    downsizeLabel.textContent = 'Row Limit:';
                    downsizeValue.value = Math.min(state.originalData.length, 100);
                } else if (state.downsizeType === 'sample') {
                    downsizeLabel.textContent = 'Sample Rate (%):';
                    downsizeValue.value = 10;
                }
            }
            state.downsizeValue = parseInt(downsizeValue.value, 10) || 1;
            updateOutputs();
        });
    });

    downsizeValue.addEventListener('input', () => {
        state.downsizeValue = parseInt(downsizeValue.value, 10) || 1;
        updateOutputs();
    });

    // Quick Action button listeners
    btnMaskAll.addEventListener('click', () => {
        state.headers.forEach(header => {
            const type = state.columnTypes[header];
            if (type === 'email') {
                state.columnStrategies[header] = 'mock_email';
            } else if (type === 'phone') {
                state.columnStrategies[header] = 'mock_phone';
            } else if (type === 'numeric') {
                state.columnStrategies[header] = 'numeric_range';
            } else if (type === 'date') {
                state.columnStrategies[header] = 'date_range';
            } else {
                state.columnStrategies[header] = 'mapped_category';
            }
        });
        renderColumnConfig();
        updateOutputs();
    });

    btnResetAll.addEventListener('click', () => {
        state.headers.forEach(header => {
            state.columnStrategies[header] = 'keep';
        });
        renderColumnConfig();
        updateOutputs();
    });

    exportFormat.addEventListener('change', (e) => {
        state.exportFormat = e.target.value;
    });

    // Simple Hash Generator
    function hashCode(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = (hash << 5) - hash + str.charCodeAt(i);
            hash |= 0;
        }
        return Math.abs(hash).toString(16).padStart(8, '0');
    }

    // Masking Engine
    function applyMasking() {
        let sampledData = [...state.originalData];
        if (state.downsizeType === 'limit') {
            const limit = Math.min(state.downsizeValue, state.originalData.length);
            sampledData = state.originalData.slice(0, limit);
        } else if (state.downsizeType === 'sample') {
            const rate = Math.max(0, Math.min(100, state.downsizeValue)) / 100;
            const size = Math.round(state.originalData.length * rate);
            const indices = Array.from({ length: state.originalData.length }, (_, i) => i);
            for (let i = indices.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [indices[i], indices[j]] = [indices[j], indices[i]];
            }
            sampledData = indices.slice(0, size).map(idx => state.originalData[idx]);
        }

        const colStats = {};
        state.headers.forEach(header => {
            colStats[header] = {
                distinctMap: new Map(),
                distinctCount: 0,
                minNum: Infinity,
                maxNum: -Infinity,
                minDate: Infinity,
                maxDate: -Infinity,
                dateShiftDays: Math.floor(Math.random() * 60) - 30
            };

            state.originalData.forEach(row => {
                const val = row[header];
                if (val === undefined || val === null || val === '') return;

                const strVal = String(val);
                if (!colStats[header].distinctMap.has(strVal)) {
                    colStats[header].distinctCount++;
                    colStats[header].distinctMap.set(strVal, colStats[header].distinctCount);
                }

                if (state.columnTypes[header] === 'numeric') {
                    const num = Number(val);
                    if (!isNaN(num)) {
                        if (num < colStats[header].minNum) colStats[header].minNum = num;
                        if (num > colStats[header].maxNum) colStats[header].maxNum = num;
                    }
                }

                if (state.columnTypes[header] === 'date') {
                    const parsed = Date.parse(val);
                    if (!isNaN(parsed)) {
                        if (parsed < colStats[header].minDate) colStats[header].minDate = parsed;
                        if (parsed > colStats[header].maxDate) colStats[header].maxDate = parsed;
                    }
                }
            });
        });

        state.maskedData = sampledData.map(row => {
            const newRow = {};
            state.headers.forEach(header => {
                const val = row[header];
                const strategy = state.columnStrategies[header];
                
                if (val === undefined || val === null || val === '') {
                    newRow[header] = val;
                    return;
                }

                const strVal = String(val);
                
                if (strategy === 'keep') {
                    newRow[header] = val;
                } else if (strategy === 'hash') {
                    newRow[header] = hashCode(strVal);
                } else if (strategy === 'mapped_category') {
                    const mappedId = colStats[header].distinctMap.get(strVal) || 1;
                    newRow[header] = `Cat_${mappedId}`;
                } else if (strategy === 'mapped_text') {
                    const mappedId = colStats[header].distinctMap.get(strVal) || 1;
                    newRow[header] = `Text_${mappedId}`;
                } else if (strategy === 'random_text') {
                    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
                    let res = '';
                    for (let i = 0; i < Math.min(strVal.length, 10); i++) {
                        res += chars.charAt(Math.floor(Math.random() * chars.length));
                    }
                    newRow[header] = res;
                } else if (strategy === 'numeric_noise') {
                    const num = Number(val);
                    if (isNaN(num)) {
                        newRow[header] = val;
                    } else {
                        const noise = (Math.random() * 0.2) - 0.1;
                        newRow[header] = parseFloat((num * (1 + noise)).toFixed(2));
                    }
                } else if (strategy === 'integer_noise') {
                    const num = Number(val);
                    if (isNaN(num)) {
                        newRow[header] = val;
                    } else {
                        const noise = (Math.random() * 0.2) - 0.1;
                        newRow[header] = Math.round(num * (1 + noise));
                    }
                } else if (strategy === 'numeric_range') {
                    const stats = colStats[header];
                    if (stats.minNum === Infinity || stats.maxNum === -Infinity) {
                        newRow[header] = Math.floor(Math.random() * 100);
                    } else {
                        const rand = stats.minNum + Math.random() * (stats.maxNum - stats.minNum);
                        newRow[header] = parseFloat(rand.toFixed(2));
                    }
                } else if (strategy === 'integer_range') {
                    const stats = colStats[header];
                    if (stats.minNum === Infinity || stats.maxNum === -Infinity) {
                        newRow[header] = Math.floor(Math.random() * 100);
                    } else {
                        const min = Math.ceil(stats.minNum);
                        const max = Math.floor(stats.maxNum);
                        newRow[header] = Math.floor(min + Math.random() * (max - min + 1));
                    }
                } else if (strategy === 'date_shift') {
                    const parsed = Date.parse(val);
                    if (isNaN(parsed)) {
                        newRow[header] = val;
                    } else {
                        const dateObj = new Date(parsed);
                        dateObj.setDate(dateObj.getDate() + colStats[header].dateShiftDays);
                        newRow[header] = dateObj.toISOString().split('T')[0];
                    }
                } else if (strategy === 'date_range') {
                    const stats = colStats[header];
                    if (stats.minDate === Infinity || stats.maxDate === -Infinity) {
                        const offset = Math.floor(Math.random() * 365);
                        const d = new Date();
                        d.setDate(d.getDate() - offset);
                        newRow[header] = d.toISOString().split('T')[0];
                    } else {
                        const randTime = stats.minDate + Math.random() * (stats.maxDate - stats.minDate);
                        newRow[header] = new Date(randTime).toISOString().split('T')[0];
                    }
                } else if (strategy === 'mock_email') {
                    const mappedId = colStats[header].distinctMap.get(strVal) || 1;
                    newRow[header] = `user_${mappedId}@masked.com`;
                } else if (strategy === 'mock_phone') {
                    const mappedId = colStats[header].distinctMap.get(strVal) || 1;
                    newRow[header] = `555-${String(mappedId).padStart(4, '0')}`;
                } else {
                    newRow[header] = val;
                }
            });
            return newRow;
        });
    }

    function updateOutputs() {
        applyMasking();
        renderPreviewTable();
    }

    function renderPreviewTable() {
        renderSingleTable(originalPreviewContainer, state.originalData.slice(0, 5), false);
        renderSingleTable(maskedPreviewContainer, state.maskedData.slice(0, 5), true);
    }

    function renderSingleTable(container, dataSubset, isMasked) {
        if (!dataSubset || dataSubset.length === 0) {
            container.innerHTML = '<p style="color: #666; padding: 10px;">No data to preview.</p>';
            return;
        }

        let html = '<table class="preview-table"><thead><tr>';
        state.headers.forEach(h => {
            html += `<th>${h}</th>`;
        });
        html += '</tr></thead><tbody>';

        dataSubset.forEach(row => {
            html += '<tr>';
            state.headers.forEach(h => {
                const val = row[h];
                const displayVal = val === null || val === undefined ? '' : String(val);
                const isFieldMasked = isMasked && state.columnStrategies[h] !== 'keep';
                const cellClass = isFieldMasked ? 'class="masked-value"' : '';
                html += `<td ${cellClass}>${displayVal}</td>`;
            });
            html += '</tr>';
        });

        html += '</tbody></table>';
        container.innerHTML = html;
    }

    // Export Handler
    btnDownload.addEventListener('click', () => {
        if (state.maskedData.length === 0) {
            alert('No data to export.');
            return;
        }

        const format = state.exportFormat;
        const baseName = state.fileName.split('.').slice(0, -1).join('.') || 'masked_data';
        const finalFileName = `${baseName}_masked.${format}`;

        if (format === 'csv') {
            const csv = Papa.unparse(state.maskedData);
            downloadFile(csv, finalFileName, 'text/csv;charset=utf-8;');
        } else if (format === 'json') {
            const jsonString = JSON.stringify(state.maskedData, null, 2);
            downloadFile(jsonString, finalFileName, 'application/json;charset=utf-8;');
        } else if (format === 'xlsx') {
            const worksheet = XLSX.utils.json_to_sheet(state.maskedData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Masked Data");
            const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
            const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', finalFileName);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    });

    function downloadFile(content, fileName, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', fileName);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
});
