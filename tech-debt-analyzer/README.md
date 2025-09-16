# Tech Debt Analyzer

A comprehensive tool for analyzing technical debt in codebases. Scans for TODOs, FIXMEs, deprecated code, and provides actionable insights.

## Features

- **Automated Scanning**: Finds TODOs, FIXMEs, DEPRECATED, HACKs, and WARNINGs
- **Code Metrics**: Integrates with `scc` for detailed code statistics
- **Complexity Analysis**: Identifies large files and deeply nested code
- **Web Interface**: Interactive dashboard for exploring results
- **CLI Tool**: Command-line interface for automation
- **Recommendations**: Prioritized suggestions for debt reduction

## Installation

```bash
npm install
```

## Usage

### CLI Mode

```bash
# Analyze current directory
node src/analyzer.js

# Analyze specific directory
node src/analyzer.js /path/to/project

# Results saved to tech-debt-report.json
```

### Web Server Mode

```bash
npm start
# Visit http://localhost:3000
```

## What It Detects

1. **Technical Debt Markers**
   - TODO comments
   - FIXME comments
   - @deprecated annotations
   - HACK comments
   - WARNING comments

2. **Code Quality Issues**
   - Large files (>500 lines)
   - Deeply nested code (>6 levels)
   - Language distribution

3. **Metrics** (requires `scc`)
   - Total files and lines
   - Lines of code vs comments
   - Language breakdown

## Output Format

The analyzer generates a JSON report with:
- Summary metrics
- Detailed debt items with file locations
- Prioritized recommendations
- File complexity analysis

## Development

```bash
# Run in development mode
npm run dev
```

## License

MIT