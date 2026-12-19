import { test } from 'node:test'
import assert from 'node:assert/strict'
import { split, finish } from '../src/game/geometry.ts'

test('the split and finish beams are measured from the start in meters', () => {
  assert.ok(Math.abs(split - 18.288) < 1e-9)
  assert.ok(Math.abs(finish - 402.336) < 1e-9)
})
