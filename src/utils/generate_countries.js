import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const COUNTRY_OVERRIDES = {
  MD: 'Moldavie',
  DO: 'République dominicaine',
  PS: 'Palestine',
  BY: 'Biélorussie',
  GB: 'Royaume-Uni',
  TR: 'Turquie',
  CD: 'République démocratique du Congo',
  CG: 'République du Congo',
  LA: 'Laos',
  VN: 'Vietnam',
  KR: 'Corée du Sud',
  KP: 'Corée du Nord',
  SB: 'Îles Salomon',
  IO: 'Territoire britannique de l’océan Indien',
};

const CONTINENT_OVERRIDES = {
  // Technically in Asia, but culturally and politically in Europe
  // But moved to its own continent for better display purposes
  // https://en.wikipedia.org/wiki/Geography_of_Russia#Geographical_divisions
  RU: 'RU',
};

const directory = path.dirname(fileURLToPath(import.meta.url));

function parseCsv(content) {
  const rows = [];
  let row = [];
  let value = '';
  let inQuotes = false;

  for (let index = 0; index < content.length; index += 1) {
    const character = content[index];

    if (character === '"') {
      if (inQuotes && content[index + 1] === '"') {
        value += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (character === ',' && !inQuotes) {
      row.push(value);
      value = '';
    } else if ((character === '\n' || character === '\r') && !inQuotes) {
      if (character === '\r' && content[index + 1] === '\n') index += 1;
      row.push(value);
      rows.push(row);
      row = [];
      value = '';
    } else {
      value += character;
    }
  }

  if (value || row.length > 0) {
    row.push(value);
    rows.push(row);
  }

  const [headers, ...records] = rows;
  return records.map((record) => Object.fromEntries(headers.map((header, index) => [header, record[index] ?? ''])));
}

const csv = fs.readFileSync(path.join(directory, 'countries.csv'), 'utf8');
const tsv = fs.readFileSync(path.join(directory, 'countries.tsv'), 'utf8');
const constantsPath = path.join(directory, 'constants.js');
const countries = parseCsv(csv);
const [tsvHeader, ...tsvRows] = tsv.trimEnd().split(/\r?\n/);
const tsvColumns = tsvHeader.split('\t');
const isoColumn = tsvColumns.indexOf('#ISO');
const continentColumn = tsvColumns.indexOf('Continent');

if (isoColumn < 0 || continentColumn < 0) {
  throw new Error('countries.tsv must contain #ISO and Continent columns');
}

const continentByIso = new Map(
  tsvRows.map((line) => {
    const columns = line.split('\t');
    return [columns[isoColumn], columns[continentColumn]];
  }),
);

const result = countries.map((country) => {
  const iso = country['Alpha-2 code'];
  const continent = continentByIso.get(iso);

  if (!continent) {
    throw new Error(`No continent found for country ${iso}`);
  }

  return {
    name: COUNTRY_OVERRIDES[iso] || country['French short name'].split('(')[0].trim().replaceAll("'", '’'),
    iso,
    cont: CONTINENT_OVERRIDES[iso] || continent,
  };
});

const constants = fs.readFileSync(constantsPath, 'utf8');
const worldDeclaration = /export const WORLD = \[[\s\S]*?\n\];/g;
const declarations = [...constants.matchAll(worldDeclaration)];

if (declarations.length !== 1) {
  throw new Error(`Expected one WORLD array in constants.js, found ${declarations.length}`);
}

fs.writeFileSync(constantsPath, constants.replace(worldDeclaration, `export const WORLD = ${JSON.stringify(result, null, 2)};`));

execSync(`npx prettier --write ${constantsPath}`);
