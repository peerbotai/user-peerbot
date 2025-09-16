const express = require('express');
const path = require('path');
const fs = require('fs');
const TechDebtAnalyzer = require('./analyzer');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Store analysis results
let analysisResults = {};

// API Routes
app.get('/api/analyze', async (req, res) => {
  const targetPath = req.query.path || '.';
  const analysisId = Date.now().toString();

  try {
    const analyzer = new TechDebtAnalyzer(targetPath);
    const report = await analyzer.analyze();

    analysisResults[analysisId] = report;

    res.json({
      success: true,
      analysisId,
      report
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.get('/api/report/:id', (req, res) => {
  const report = analysisResults[req.params.id];

  if (!report) {
    return res.status(404).json({
      success: false,
      error: 'Report not found'
    });
  }

  res.json({
    success: true,
    report
  });
});

app.get('/api/reports', (req, res) => {
  const reports = Object.entries(analysisResults).map(([id, report]) => ({
    id,
    timestamp: report.timestamp,
    path: report.path,
    totalDebtItems: report.summary.totalDebtItems
  }));

  res.json({
    success: true,
    reports
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Tech Debt Analyzer running at http://localhost:${PORT}`);
});