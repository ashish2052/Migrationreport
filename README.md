# Sales Dashboard (React Version)

This is a React replication of the Sales Dashboard.

## Project Structure

- `src/components`: Contains all the UI components (Header, Tabs, Charts, Tables).
- `src/utils.js`: Helper functions for date parsing, formatting, and data processing.
- `src/App.jsx`: Main application logic, state management, and data fetching.
- `src/index.css`: Global styles and Tailwind directives.

## Prerequisites

You need Node.js and npm installed on your machine.

## Setup & Run

1.  Open a terminal in this directory.
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the development server:
    ```bash
    npm run dev
    ```
4.  Open the link shown in the terminal (usually `http://localhost:5173`) to view the dashboard.

## Features

-   **Data Fetching**: Fetches data from Cloudflare workers.
-   **Filtering**: Filter by Fiscal Year, Date Range, Consultant, and Provider.
-   **KPI Cards**: Displays Total Sales, Selected Period, Last FY, YTD (with comparison), Projection, and Period-over-Period growth.
-   **Visualizations**:
    -   Overview: Monthly/Quarterly Sales Bar Chart, Provider Share Doughnut, Consultant Share Doughnut.
    -   Provider Breakdown: Bar chart and detailed table.
    -   Consultant Breakdown: Bar chart, detailed table (HE/VET/PY split), and Underperformers list.
    -   Projections: Actual vs Projected monthly sales.
    -   FY Compare: Total sales comparison across all Fiscal Years.
    -   AR: Admission and Migration Receivable aging buckets.

## Fixes & Improvements

-   **React Architecture**: Component-based structure for better maintainability.
-   **State Management**: Robust state handling for filters and data.
-   **Projections**: Fixed logic to correctly calculate and display monthly projections based on YTD average.
-   **FY Compare**: Correctly aggregates data across all available years for comparison.
