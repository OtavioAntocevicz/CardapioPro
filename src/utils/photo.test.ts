import { expect, it } from 'vitest'
import { smallPhoto } from './photo'

it('troca só o tamanho das fotos que têm os dois', () => {
  expect(smallPhoto('https://x/r1/abc-g.jpg')).toBe('https://x/r1/abc-p.jpg')
  expect(smallPhoto('https://x/r1/abc.jpg')).toBe('https://x/r1/abc.jpg')
  expect(smallPhoto('blob:https://x/abc')).toBe('blob:https://x/abc')
})
