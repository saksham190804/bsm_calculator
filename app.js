// Black-Scholes-Merton Option Pricing Calculator
class BSMCalculator {
    constructor() {
        this.inputs = {
            S0: document.getElementById('S0'),
            X: document.getElementById('X'),
            T: document.getElementById('T'),
            r: document.getElementById('r'),
            sigma: document.getElementById('sigma')
        };

        this.results = {
            callPrice: document.getElementById('callPrice'),
            putPrice: document.getElementById('putPrice'),
            d1Value: document.getElementById('d1Value'),
            d2Value: document.getElementById('d2Value'),
            nd1Value: document.getElementById('nd1Value'),
            nd2Value: document.getElementById('nd2Value'),
            callBadge: document.getElementById('callBadge'),
            putBadge: document.getElementById('putBadge'),
            calculationStatus: document.getElementById('calculationStatus'),
            detailsSection: document.getElementById('detailsSection')
        };

        this.sampleBtn = document.getElementById('sampleBtn');
        this.resetBtn = document.getElementById('resetBtn');

        this.debounceTimer = null;
        this.init();
    }

    init() {
        console.log('Initializing BSM Calculator...');
        
        // Add event listeners to all input fields
        Object.values(this.inputs).forEach(input => {
            if (input) {
                input.addEventListener('input', () => this.handleInputChange());
                input.addEventListener('change', () => this.handleInputChange());
                input.addEventListener('blur', () => this.validateInput(input));
            }
        });

        // Add button event listeners
        if (this.sampleBtn) {
            this.sampleBtn.addEventListener('click', () => this.loadSampleData());
        }
        if (this.resetBtn) {
            this.resetBtn.addEventListener('click', () => this.resetForm());
        }

        // Initial status
        this.updateStatus('Waiting for inputs...', 'fas fa-clock');
        
        console.log('BSM Calculator initialized successfully');
    }

    handleInputChange() {
        // Clear previous timer
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
        }

        // Debounce calculations to avoid excessive computation
        this.debounceTimer = setTimeout(() => {
            this.validateAndCalculate();
        }, 300);
    }

    validateInput(input) {
        if (!input) return true;
        
        const value = parseFloat(input.value);
        const errorElement = document.getElementById(`${input.id}-error`);
        let isValid = true;
        let errorMessage = '';

        // Remove previous error state
        input.classList.remove('error');
        if (errorElement) {
            errorElement.classList.remove('show');
        }

        if (!input.value.trim()) {
            return true; // Empty is okay, just don't calculate
        }

        if (isNaN(value)) {
            isValid = false;
            errorMessage = 'Please enter a valid number';
        } else {
            switch (input.id) {
                case 'S0':
                case 'X':
                    if (value <= 0) {
                        isValid = false;
                        errorMessage = 'Price must be greater than 0';
                    }
                    break;
                case 'T':
                    if (value <= 0) {
                        isValid = false;
                        errorMessage = 'Time must be greater than 0';
                    } else if (value > 10) {
                        isValid = false;
                        errorMessage = 'Time should be reasonable (≤ 10 years)';
                    }
                    break;
                case 'r':
                    if (value < 0) {
                        isValid = false;
                        errorMessage = 'Rate cannot be negative';
                    } else if (value > 100) {
                        isValid = false;
                        errorMessage = 'Rate seems too high (> 100%)';
                    }
                    break;
                case 'sigma':
                    if (value <= 0) {
                        isValid = false;
                        errorMessage = 'Volatility must be greater than 0';
                    } else if (value > 500) {
                        isValid = false;
                        errorMessage = 'Volatility seems too high (> 500%)';
                    }
                    break;
            }
        }

        if (!isValid && errorElement) {
            input.classList.add('error');
            errorElement.textContent = errorMessage;
            errorElement.classList.add('show');
        }

        return isValid;
    }

    validateAndCalculate() {
        const inputValues = {};
        let allInputsValid = true;
        let allInputsPresent = true;

        console.log('Starting validation...');

        // Check each input
        for (const [key, input] of Object.entries(this.inputs)) {
            if (!input) {
                console.error(`Input element ${key} not found`);
                continue;
            }

            const value = input.value.trim();
            
            if (!value) {
                allInputsPresent = false;
                console.log(`Input ${key} is empty`);
                continue;
            }

            const numericValue = parseFloat(value);
            
            if (isNaN(numericValue)) {
                allInputsValid = false;
                console.log(`Input ${key} is not a valid number: ${value}`);
                continue;
            }

            if (!this.validateInput(input)) {
                allInputsValid = false;
                console.log(`Input ${key} failed validation`);
                continue;
            }

            inputValues[key] = numericValue;
        }

        console.log('Input validation results:', { 
            allInputsPresent, 
            allInputsValid, 
            inputValues,
            requiredCount: Object.keys(this.inputs).length,
            providedCount: Object.keys(inputValues).length
        });

        if (!allInputsPresent) {
            this.updateStatus('Enter all parameters to calculate...', 'fas fa-info-circle');
            this.hideResults();
            return;
        }

        if (!allInputsValid) {
            this.updateStatus('Please fix input errors...', 'fas fa-exclamation-triangle');
            this.hideResults();
            return;
        }

        if (Object.keys(inputValues).length === 5) {
            // Convert percentages to decimals
            const parameters = {
                S0: inputValues.S0,
                X: inputValues.X,
                T: inputValues.T,
                r: inputValues.r / 100.0,  // Convert percentage to decimal
                sigma: inputValues.sigma / 100.0  // Convert percentage to decimal
            };

            console.log('Converted parameters:', parameters);

            this.updateStatus('Calculating...', 'fas fa-spinner', 'calculating');
            
            // Calculate immediately
            this.calculate(parameters);
        } else {
            this.updateStatus('Please provide all parameters...', 'fas fa-exclamation-triangle');
            this.hideResults();
        }
    }

    calculate(params) {
        try {
            const { S0, X, T, r, sigma } = params;
            
            console.log('Calculating BSM with parameters:', params);

            // Validate parameters
            if (S0 <= 0 || X <= 0 || T <= 0 || sigma <= 0) {
                throw new Error(`Invalid parameters: S0=${S0}, X=${X}, T=${T}, sigma=${sigma}`);
            }

            // Calculate d1
            const lnSX = Math.log(S0 / X);
            const sigmaSquared = sigma * sigma;
            const sqrtT = Math.sqrt(T);
            
            const d1 = (lnSX + T * (r + sigmaSquared / 2)) / (sigma * sqrtT);
            const d2 = d1 - sigma * sqrtT;

            console.log('d1 calculation:', { lnSX, sigmaSquared, sqrtT, d1, d2 });

            // Calculate cumulative normal distributions
            const nd1 = this.normalCDF(d1);
            const nd2 = this.normalCDF(d2);
            const nNegD1 = this.normalCDF(-d1);
            const nNegD2 = this.normalCDF(-d2);

            console.log('Normal distributions:', { nd1, nd2, nNegD1, nNegD2 });

            // Calculate option prices
            const discountFactor = Math.exp(-r * T);
            const callPrice = S0 * nd1 - X * discountFactor * nd2;
            const putPrice = X * discountFactor * nNegD2 - S0 * nNegD1;

            console.log('Prices calculated:', { discountFactor, callPrice, putPrice });

            // Ensure non-negative prices
            const finalCallPrice = Math.max(0, callPrice);
            const finalPutPrice = Math.max(0, putPrice);

            console.log('Final prices:', { finalCallPrice, finalPutPrice });

            // Display results
            this.displayResults({
                callPrice: finalCallPrice,
                putPrice: finalPutPrice,
                d1: d1,
                d2: d2,
                nd1: nd1,
                nd2: nd2
            });

            this.updateStatus('Calculation complete', 'fas fa-check-circle', 'complete');

        } catch (error) {
            console.error('Calculation error:', error);
            this.updateStatus('Error in parameters or calculation', 'fas fa-exclamation-circle');
            this.hideResults();
        }
    }

    // Improved cumulative normal distribution function
    normalCDF(x) {
        // Using Abramowitz and Stegun approximation
        const a1 = 0.31938153;
        const a2 = -0.356563782;
        const a3 = 1.781477937;
        const a4 = -1.821255978;
        const a5 = 1.330274429;
        
        const k = 1.0 / (1.0 + 0.2316419 * Math.abs(x));
        const k2 = k * k;
        const k3 = k2 * k;
        const k4 = k3 * k;
        const k5 = k4 * k;
        
        const w = a1 * k + a2 * k2 + a3 * k3 + a4 * k4 + a5 * k5;
        const pdf = Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
        
        if (x >= 0) {
            return 1.0 - pdf * w;
        } else {
            return pdf * w;
        }
    }

    displayResults(results) {
        const { callPrice, putPrice, d1, d2, nd1, nd2 } = results;

        console.log('Displaying results:', results);

        try {
            // Format prices with exactly 6 decimal places
            if (this.results.callPrice) {
                this.results.callPrice.textContent = `$${callPrice.toFixed(6)}`;
            }
            if (this.results.putPrice) {
                this.results.putPrice.textContent = `$${putPrice.toFixed(6)}`;
            }

            // Display calculation details
            if (this.results.d1Value) {
                this.results.d1Value.textContent = d1.toFixed(6);
            }
            if (this.results.d2Value) {
                this.results.d2Value.textContent = d2.toFixed(6);
            }
            if (this.results.nd1Value) {
                this.results.nd1Value.textContent = nd1.toFixed(6);
            }
            if (this.results.nd2Value) {
                this.results.nd2Value.textContent = nd2.toFixed(6);
            }

            // Show details section
            if (this.results.detailsSection) {
                this.results.detailsSection.style.display = 'block';
            }

            // Add animation classes
            const callOption = document.querySelector('.call-option');
            const putOption = document.querySelector('.put-option');
            
            if (callOption) {
                callOption.classList.add('animate');
                setTimeout(() => callOption.classList.remove('animate'), 500);
            }
            if (putOption) {
                putOption.classList.add('animate');
                setTimeout(() => putOption.classList.remove('animate'), 500);
            }

            // Determine which option is more valuable
            if (this.results.callBadge && this.results.putBadge) {
                if (callPrice > putPrice) {
                    this.results.callBadge.textContent = 'Higher Value';
                    this.results.callBadge.className = 'result-badge show higher';
                    this.results.putBadge.className = 'result-badge';
                } else if (putPrice > callPrice) {
                    this.results.putBadge.textContent = 'Higher Value';
                    this.results.putBadge.className = 'result-badge show higher';
                    this.results.callBadge.className = 'result-badge';
                } else {
                    this.results.callBadge.textContent = 'Equal Value';
                    this.results.putBadge.textContent = 'Equal Value';
                    this.results.callBadge.className = 'result-badge show';
                    this.results.putBadge.className = 'result-badge show';
                }
            }

        } catch (error) {
            console.error('Error displaying results:', error);
        }
    }

    hideResults() {
        if (this.results.callPrice) {
            this.results.callPrice.textContent = '$0.000000';
        }
        if (this.results.putPrice) {
            this.results.putPrice.textContent = '$0.000000';
        }
        if (this.results.detailsSection) {
            this.results.detailsSection.style.display = 'none';
        }
        if (this.results.callBadge) {
            this.results.callBadge.className = 'result-badge';
        }
        if (this.results.putBadge) {
            this.results.putBadge.className = 'result-badge';
        }
    }

    updateStatus(message, icon, className = '') {
        if (this.results.calculationStatus) {
            this.results.calculationStatus.innerHTML = `<i class="${icon}"></i> ${message}`;
            this.results.calculationStatus.className = `calculation-status ${className}`;
        }
    }

    loadSampleData() {
        console.log('Loading sample data...');
        
        const sampleData = {
            S0: '100',
            X: '105', 
            T: '0.25',
            r: '5',
            sigma: '20'
        };

        if (this.sampleBtn) {
            this.sampleBtn.classList.add('loading');
        }
        
        setTimeout(() => {
            // Set values
            Object.entries(sampleData).forEach(([key, value]) => {
                if (this.inputs[key]) {
                    this.inputs[key].value = value;
                    console.log(`Set ${key} to ${value}`);
                }
            });

            // Trigger calculation
            this.validateAndCalculate();

            if (this.sampleBtn) {
                this.sampleBtn.classList.remove('loading');
                
                // Show feedback
                const originalText = this.sampleBtn.innerHTML;
                this.sampleBtn.innerHTML = '<i class="fas fa-check"></i> Loaded!';
                setTimeout(() => {
                    this.sampleBtn.innerHTML = originalText;
                }, 1500);
            }
        }, 300);
    }

    resetForm() {
        console.log('Resetting form...');
        
        if (this.resetBtn) {
            this.resetBtn.classList.add('loading');
        }
        
        setTimeout(() => {
            // Clear all inputs
            Object.values(this.inputs).forEach(input => {
                if (input) {
                    input.value = '';
                    input.classList.remove('error');
                }
            });

            // Clear error messages
            document.querySelectorAll('.error-message').forEach(error => {
                error.classList.remove('show');
            });

            // Hide results
            this.hideResults();
            this.updateStatus('Waiting for inputs...', 'fas fa-clock');

            if (this.resetBtn) {
                this.resetBtn.classList.remove('loading');
                
                const originalText = this.resetBtn.innerHTML;
                this.resetBtn.innerHTML = '<i class="fas fa-check"></i> Reset!';
                setTimeout(() => {
                    this.resetBtn.innerHTML = originalText;
                }, 1500);
            }
        }, 200);
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing BSM Calculator...');
    
    try {
        // Initialize the calculator
        window.bsmCalculator = new BSMCalculator();
        
        // Add keyboard shortcuts
        document.addEventListener('keydown', (event) => {
            if ((event.ctrlKey || event.metaKey) && event.key === 'r') {
                event.preventDefault();
                if (window.bsmCalculator) {
                    window.bsmCalculator.resetForm();
                }
            }
            
            if ((event.ctrlKey || event.metaKey) && event.key === 's') {
                event.preventDefault();
                if (window.bsmCalculator) {
                    window.bsmCalculator.loadSampleData();
                }
            }
        });
        
        // Navigation with Enter key
        const inputs = document.querySelectorAll('input');
        inputs.forEach((input, index) => {
            input.addEventListener('keydown', (event) => {
                if (event.key === 'Enter') {
                    const nextInput = inputs[index + 1];
                    if (nextInput) {
                        nextInput.focus();
                    } else {
                        input.blur();
                    }
                }
            });
        });
        
        console.log('🚀 BSM Option Pricing Calculator initialized successfully!');
        console.log('💡 Keyboard shortcuts: Ctrl+R (Reset), Ctrl+S (Sample Data)');
        
    } catch (error) {
        console.error('Failed to initialize BSM Calculator:', error);
    }
});