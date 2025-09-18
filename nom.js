const parse = require('acorn').parse;

function jsToCpp(jsCode) {
  const ast = parse(jsCode, { ecmaVersion: 2020, sourceType: 'module' });
  return generateCppFromAst(ast);
}

function generateCppType(value) {
  if (typeof value === 'number') return value % 1 === 0 ? 'int' : 'float';
  if (typeof value === 'string') return 'string';
  if (value === null || value === undefined) return 'void*';
  return 'auto';
}

function generateCppFromAst(ast) {
  let cppCode = '';
  for (const node of ast.body) {
    switch (node.type) {
      case 'VariableDeclaration':
        cppCode += processVariableDeclaration(node);
        break;
      case 'FunctionDeclaration':
        cppCode += processFunctionDeclaration(node);
        break;
      case 'ForStatement':
        cppCode += processForLoop(node);
        break;
      default:
        throw new Error(`Unsupported node type: ${node.type}`);
    }
  }
  return cppCode;
}

function processVariableDeclaration(node) {
  let cppDeclaration = '';
  node.declarations.forEach(declaration => {
    const id = declaration.id.name;
    const value = declaration.init ? declaration.init.value : '0';
    const type = generateCppType(value);
    cppDeclaration += `${type} ${id} = ${value};\n`;
  });
  return cppDeclaration;
}

function processFunctionDeclaration(node) {
  const name = node.id.name;
  const params = node.params.map(param => `${param.type === 'Identifier' ? 'int ' + param.name : ''}`);
  const body = node.body.body.map(statement => generateCppFromAst(statement)).join('\n');
  return `void ${name}(${params.join(', ')}) {\n${body}\n}\n`;
}

function processForLoop(node) {
  const init = node.init ? generateCppFromAst(node.init) : '';
  const test = node.test ? generateCppType(node.test.value) === 'bool' ? node.test.value : 'true' : 'true';
  const update = node.update ? generateCppFromAst(node.update) : '';
  const body = node.body.body.map(statement => generateCppFromAst(statement)).join('\n');
  return `for (${init}; ${test}; ${update}) {\n${body}\n}\n`;
}
