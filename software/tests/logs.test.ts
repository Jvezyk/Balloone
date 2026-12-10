import test from 'node:test'
import assert from 'node:assert/strict'
import { filterLogs, formatLogExport } from '../src/utils/logs.ts'

const entries = [
  { id: 1, level: 'INFO' as const, message: 'Sessão demonstrativa' },
  { id: 2, level: 'WARN' as const, message: 'Sem conexão física' }
]

test('retorna todos os registros sem alterar a origem', () => {
  const result = filterLogs(entries, 'ALL')
  assert.deepEqual(result, entries)
  assert.notEqual(result, entries)
})
test('filtra por nível', () => {
  assert.deepEqual(filterLogs(entries, 'WARN'), [entries[1]])
})
test('retorna lista vazia para nível ausente', () => {
  assert.deepEqual(filterLogs(entries, 'ERROR'), [])
})
test('exportação identifica dados offline', () => {
  const result = formatLogExport(filterLogs(entries, 'WARN'))
  assert.match(result, /offline/)
  assert.match(result, /\[WARN\] Sem conexão física/)
  assert.doesNotMatch(result, /\[INFO\]/)
})
test('exporta lista vazia sem erro', () => {
  assert.match(formatLogExport([]), /offline/)
})
