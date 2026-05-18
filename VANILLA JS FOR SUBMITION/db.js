/*
 * Cost Manager Database Library
 * Follows Professional JavaScript Style Guide
 */

(function (window) {
    // Private variables
    let _dbName = "";
    const DEFAULT_RATES_URL = "https://eliameerson.github.io/currency-api/rates.json";

    const db = {
        /*
         * Initializes the database connection.
         * @param {string} databaseName
         * @param {number} databaseVersion
         * @returns {Object} The database instance
         */
        openCostsDB: function (databaseName, databaseVersion) {
            _dbName = databaseName;
            if (!localStorage.getItem(_dbName)) {
                localStorage.setItem(_dbName, JSON.stringify([]));
            }
            console.log(`Database "${_dbName}" (v${databaseVersion}) is ready.`);
            return this;
        },

        /*
         * Adds a new cost item to localStorage.
         * @param {Object} cost - {sum, currency, category, description}
         * @returns {Object} The saved cost item
         */
        addCost: function (cost) {
            const costs = JSON.parse(localStorage.getItem(_dbName)) || [];

            // Create the new item with the current date
            const newCost = {
                sum: Number(cost.sum),
                currency: cost.currency,
                category: cost.category,
                description: cost.description,
                date: {
                    day: new Date().getDate(),
                    month: new Date().getMonth() + 1, // JS months are 0-11
                    year: new Date().getFullYear()
                }
            };

            costs.push(newCost);
            localStorage.setItem(_dbName, JSON.stringify(costs));
            return newCost;
        },

        /*
         * Fetches exchange rates from the server.
         * @param {string} customUrl - Optional URL from settings
         * @returns {Promise<Object>} Exchange rates
         */
        _fetchRates: async function (customUrl) {
            const url = customUrl || DEFAULT_RATES_URL;
            try {
                const response = await fetch(url);
                return await response.json();
            } catch (error) {
                console.error("Failed to fetch rates, using 1:1 fallback", error);
                //return { "USD": 1, "ILS": 3.4, "GBP": 0.6, "EURO": 0.7 };
            }
        },

        /*
         * Generates a detailed report for a specific month/year.
         * @param {string} targetCurrency - USD, ILS, GBP, EURO
         * @param {number} year
         * @param {number} month
         * @returns {Promise<Object>} The report object
         */
        getReport: async function (targetCurrency, year, month) {
            const currentYear = year || new Date().getFullYear();
            const currentMonth = month || (new Date().getMonth() + 1);
            const costs = JSON.parse(localStorage.getItem(_dbName)) || [];
            const rates = await this._fetchRates();

            // Filter costs by date
            const filteredCosts = costs.filter(c =>
                c.date.month === currentMonth && c.date.year === currentYear
            );

            let totalSum = 0;

            // Convert each cost to target currency
            // Formula: (Sum / RateOfOriginal) * RateOfTarget
            const processedCosts = filteredCosts.map(c => {
                const sumInUSD = c.sum / rates[c.currency];
                const convertedSum = sumInUSD * rates[targetCurrency];
                totalSum += convertedSum;

                return {
                    ...c,
                    // Note: The requirement says to keep original currency in the list
                    // but the total is in the target currency.
                };
            });

            return {
                year: currentYear,
                month: currentMonth,
                costs: processedCosts,
                total: {
                    currency: targetCurrency,
                    sum: Number(totalSum.toFixed(2))
                }
            };
        }
    };

    // Expose to global object
    window.db = db;

})(window);