import readlineSync from 'readline-sync';

// Colorful helper functions
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

const history = [];

function clearScreen() {
  console.clear();
}

function showHeader() {
  console.log(`${colors.cyan}=====================================${colors.reset}`);
  console.log(`${colors.bright}${colors.green}      Interactive CLI Calculator     ${colors.reset}`);
  console.log(`${colors.cyan}=====================================${colors.reset}`);
}

function getNumber(promptText) {
  while (true) {
    const input = readlineSync.question(promptText);
    const num = parseFloat(input);
    if (!isNaN(num)) {
      return num;
    }
    console.log(`${colors.red}Error: Invalid number. Please try again.${colors.reset}`);
  }
}

function displayHistory() {
  clearScreen();
  showHeader();
  console.log(`\n${colors.yellow}--- Calculation History ---${colors.reset}`);
  if (history.length === 0) {
    console.log(`${colors.dim}No calculations yet.${colors.reset}`);
  } else {
    history.forEach((entry, index) => {
      console.log(`${colors.dim}[${index + 1}]${colors.reset} ${entry}`);
    });
  }
  readlineSync.question(`\nPress Enter to return to the main menu...`);
}

function runCalculator() {
  while (true) {
    clearScreen();
    showHeader();
    
    console.log(`\nSelect an operation:`);
    console.log(`1. Add (+)`);
    console.log(`2. Subtract (-)`);
    console.log(`3. Multiply (*)`);
    console.log(`4. Divide (/)`);
    console.log(`5. View History`);
    console.log(`6. Exit`);
    
    const choice = readlineSync.question(`\nEnter your choice (1-6): `).trim();
    
    if (choice === '6') {
      console.log(`\n${colors.green}Thank you for using Interactive CLI Calculator! Goodbye!${colors.reset}\n`);
      break;
    }
    
    if (choice === '5') {
      displayHistory();
      continue;
    }
    
    if (!['1', '2', '3', '4'].includes(choice)) {
      readlineSync.question(`\n${colors.red}Invalid option! Press Enter to try again.${colors.reset}`);
      continue;
    }
    
    console.log();
    const num1 = getNumber(`Enter first number: `);
    const num2 = getNumber(`Enter second number: `);
    
    let result;
    let operator;
    
    switch (choice) {
      case '1':
        result = num1 + num2;
        operator = '+';
        break;
      case '2':
        result = num1 - num2;
        operator = '-';
        break;
      case '3':
        result = num1 * num2;
        operator = '*';
        break;
      case '4':
        if (num2 === 0) {
          result = null;
          operator = '/';
          console.log(`\n${colors.red}Error: Division by zero is not allowed!${colors.reset}`);
          readlineSync.question(`\nPress Enter to continue...`);
          continue;
        }
        result = num1 / num2;
        operator = '/';
        break;
    }
    
    if (result !== null) {
      const calculationString = `${num1} ${operator} ${num2} = ${result}`;
      history.push(calculationString);
      
      console.log(`\n${colors.green}${colors.bright}Result: ${calculationString}${colors.reset}`);
      readlineSync.question(`\nPress Enter to continue...`);
    }
  }
}

runCalculator();
