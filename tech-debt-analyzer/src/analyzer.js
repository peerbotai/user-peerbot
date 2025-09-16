#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const glob = require('glob');
const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

class TechDebtAnalyzer {
  constructor(targetPath = '.') {
    this.targetPath = targetPath;
    this.report = {
      timestamp: new Date().toISOString(),
      path: path.resolve(targetPath),
      metrics: {},
      techDebt: {
        todos: [],
        fixmes: [],
        deprecated: [],
        hacks: [],
        warnings: []
      },
      fileAnalysis: {},
      summary: {}
    };
  }

  async analyze() {
    console.log('🔍 Starting tech debt analysis...');
    
    await this.getProjectMetrics();
    await this.scanForDebtMarkers();
    await this.analyzeComplexity();
    this.generateSummary();
    
    return this.report;
  }

  async getProjectMetrics() {
    console.log('📊 Gathering project metrics...');
    
    try {
      // Try to use scc if available
      const { stdout } = await execAsync(`scc ${this.targetPath} --format json`);
      const sccData = JSON.parse(stdout);
      
      this.report.metrics = {
        totalFiles: sccData.reduce((acc, lang) => acc + lang.Count, 0),
        totalLines: sccData.reduce((acc, lang) => acc + lang.Lines, 0),
        totalCode: sccData.reduce((acc, lang) => acc + lang.Code, 0),
        totalComments: sccData.reduce((acc, lang) => acc + lang.Comment, 0),
        totalBlanks: sccData.reduce((acc, lang) => acc + lang.Blank, 0),
        languages: sccData.map(lang => ({
          name: lang.Name,
          files: lang.Count,
          lines: lang.Lines,
          code: lang.Code
        }))
      };
    } catch (error) {
      // Fallback to basic counting
      console.log('ℹ️  scc not found, using basic metrics...');
      const files = glob.sync('**/*.{js,ts,jsx,tsx,py,java,go,rb,php,cs,cpp,c,h,hpp}', {
        cwd: this.targetPath,
        ignore: ['**/node_modules/**', '**/vendor/**', '**/dist/**', '**/build/**']
      });
      
      this.report.metrics = {
        totalFiles: files.length,
        languages: []
      };
    }
  }

  async scanForDebtMarkers() {
    console.log('🔎 Scanning for technical debt markers...');
    
    const patterns = {
      todos: /TODO[: ](.+)/gi,
      fixmes: /FIXME[: ](.+)/gi,
      deprecated: /@deprecated|DEPRECATED[: ](.+)/gi,
      hacks: /HACK[: ](.+)/gi,
      warnings: /WARNING[: ](.+)/gi
    };
    
    const files = glob.sync('**/*.{js,ts,jsx,tsx,py,java,go,rb,php,cs,cpp,c,h,hpp,md,yml,yaml,json}', {
      cwd: this.targetPath,
      ignore: ['**/node_modules/**', '**/vendor/**', '**/dist/**', '**/build/**', '.git/**']
    });
    
    for (const file of files) {
      const filePath = path.join(this.targetPath, file);
      try {
        const content = fs.readFileSync(filePath, 'utf-8');
        const lines = content.split('\n');
        
        lines.forEach((line, index) => {
          for (const [type, pattern] of Object.entries(patterns)) {
            const matches = line.match(pattern);
            if (matches) {
              this.report.techDebt[type].push({
                file: file,
                line: index + 1,
                text: line.trim(),
                message: matches[1] ? matches[1].trim() : line.trim()
              });
            }
          }
        });
      } catch (error) {
        // Skip files that can't be read
      }
    }
  }

  async analyzeComplexity() {
    console.log('📈 Analyzing code complexity...');
    
    const complexFiles = [];
    const largeFiles = [];
    
    const files = glob.sync('**/*.{js,ts,jsx,tsx,py,java,go,rb,php,cs,cpp,c,h,hpp}', {
      cwd: this.targetPath,
      ignore: ['**/node_modules/**', '**/vendor/**', '**/dist/**', '**/build/**']
    });
    
    for (const file of files) {
      const filePath = path.join(this.targetPath, file);
      try {
        const stats = fs.statSync(filePath);
        const content = fs.readFileSync(filePath, 'utf-8');
        const lines = content.split('\n').length;
        
        // Flag large files
        if (lines > 500) {
          largeFiles.push({
            file: file,
            lines: lines,
            size: `${(stats.size / 1024).toFixed(2)} KB`
          });
        }
        
        // Simple complexity check - deeply nested code
        const maxIndentation = Math.max(...content.split('\n').map(line => {
          const match = line.match(/^(\s*)/); 
          return match ? match[1].length : 0;
        }));
        
        if (maxIndentation > 24) { // More than 6 levels of indentation
          complexFiles.push({
            file: file,
            maxIndentation: maxIndentation,
            estimatedNesting: Math.floor(maxIndentation / 4)
          });
        }
      } catch (error) {
        // Skip files that can't be analyzed
      }
    }
    
    this.report.fileAnalysis = {
      largeFiles: largeFiles.sort((a, b) => b.lines - a.lines).slice(0, 20),
      complexFiles: complexFiles.sort((a, b) => b.maxIndentation - a.maxIndentation).slice(0, 20)
    };
  }

  generateSummary() {
    console.log('📋 Generating summary...');
    
    const debtCount = Object.values(this.report.techDebt).reduce((acc, items) => acc + items.length, 0);
    
    this.report.summary = {
      totalDebtItems: debtCount,
      debtBreakdown: {
        todos: this.report.techDebt.todos.length,
        fixmes: this.report.techDebt.fixmes.length,
        deprecated: this.report.techDebt.deprecated.length,
        hacks: this.report.techDebt.hacks.length,
        warnings: this.report.techDebt.warnings.length
      },
      metrics: this.report.metrics,
      recommendations: this.generateRecommendations()
    };
  }

  generateRecommendations() {
    const recommendations = [];
    const { todos, fixmes, deprecated, hacks } = this.report.techDebt;
    
    if (todos.length > 50) {
      recommendations.push({
        priority: 'high',
        type: 'todos',
        message: `Found ${todos.length} TODOs. Consider creating tickets for these items.`
      });
    }
    
    if (fixmes.length > 20) {
      recommendations.push({
        priority: 'critical',
        type: 'fixmes', 
        message: `Found ${fixmes.length} FIXMEs. These should be addressed urgently.`
      });
    }
    
    if (deprecated.length > 0) {
      recommendations.push({
        priority: 'medium',
        type: 'deprecated',
        message: `Found ${deprecated.length} deprecated items. Plan migration to modern alternatives.`
      });
    }
    
    if (hacks.length > 0) {
      recommendations.push({
        priority: 'high',
        type: 'hacks',
        message: `Found ${hacks.length} HACKs. These indicate shortcuts that need proper solutions.`
      });
    }
    
    if (this.report.fileAnalysis.largeFiles.length > 0) {
      recommendations.push({
        priority: 'medium',
        type: 'refactor',
        message: `Found ${this.report.fileAnalysis.largeFiles.length} large files. Consider breaking them into smaller modules.`
      });
    }
    
    return recommendations;
  }

  saveReport(outputPath) {
    const reportPath = outputPath || path.join(this.targetPath, 'tech-debt-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(this.report, null, 2));
    console.log(`\n✅ Report saved to: ${reportPath}`);
    return reportPath;
  }
}

// CLI interface
if (require.main === module) {
  const args = process.argv.slice(2);
  const targetPath = args[0] || '.';
  
  const analyzer = new TechDebtAnalyzer(targetPath);
  
  analyzer.analyze()
    .then(report => {
      console.log('\n📊 Tech Debt Summary:');
      console.log(`Total debt items: ${report.summary.totalDebtItems}`);
      console.log(`- TODOs: ${report.summary.debtBreakdown.todos}`);
      console.log(`- FIXMEs: ${report.summary.debtBreakdown.fixmes}`);
      console.log(`- Deprecated: ${report.summary.debtBreakdown.deprecated}`);
      console.log(`- HACKs: ${report.summary.debtBreakdown.hacks}`);
      console.log(`- Warnings: ${report.summary.debtBreakdown.warnings}`);
      
      if (report.summary.recommendations.length > 0) {
        console.log('\n🎯 Recommendations:');
        report.summary.recommendations.forEach(rec => {
          const icon = rec.priority === 'critical' ? '🔴' : rec.priority === 'high' ? '🟠' : '🟡';
          console.log(`${icon} ${rec.message}`);
        });
      }
      
      analyzer.saveReport();
    })
    .catch(error => {
      console.error('Error analyzing tech debt:', error);
      process.exit(1);
    });
}

module.exports = TechDebtAnalyzer;