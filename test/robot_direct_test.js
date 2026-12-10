'use strict'

/* global describe, beforeEach, afterEach, it */
/* eslint-disable no-unused-expressions */

// Assertions and Stubbing
const chai = require('chai')
const sinon = require('sinon')
chai.use(require('sinon-chai'))

const expect = chai.expect

// Hubot classes
const Robot = require('../src/robot')
const TextMessage = require('../src/message').TextMessage

// mock `hubot-mock-adapter` module from fixture
const mockery = require('mockery')

const file = {
  file_id: '1',
  name: 'a.txt',
  content_type: 'text/plain',
  content_size: 1,
  url: 'https://example.com/files/1'
}
const files = { files: [file, { ...file, file_id: '2', name: 'b.txt' }] }
const stamp = { stamp_set: '3', stamp_index: '1152921507291203198' }

describe('Robot with JSON matchers', function () {
  beforeEach(async function () {
    mockery.enable({
      warnOnReplace: false,
      warnOnUnregistered: false
    })
    mockery.registerMock('hubot-mock-adapter', require('./fixtures/mock-adapter.js'))
    this.robot = new Robot('mock-adapter', false, 'TestHubot')
    await this.robot.loadAdapter()
    this.robot.run()

    this.user = this.robot.brain.userForId('1', {
      name: 'hubottester',
      room: '#mocha'
    })

    this.receive = (text, type) => {
      const message = new TextMessage(this.user, text, 'mid-1', undefined, type)
      return new Promise((resolve) => this.robot.receive(message, resolve))
    }
  })

  afterEach(function () {
    mockery.disable()
    this.robot.shutdown()
  })

  const cases = [
    { prop: 'file', json: file, type: 'file', called: true },
    { prop: 'file', json: file, type: 'textMultipleFile', called: true },
    { prop: 'file', json: file, type: 'text', called: false },
    { prop: 'file', json: file, type: undefined, called: true },
    { prop: 'files', json: files, type: 'textMultipleFile', called: true },
    { prop: 'files', json: files, type: 'file', called: false },
    { prop: 'files', json: files, type: 'text', called: false },
    { prop: 'files', json: files, type: undefined, called: true },
    { prop: 'stamp', json: stamp, type: 'stamp', called: true },
    { prop: 'stamp', json: stamp, type: undefined, called: true }
  ]

  const methods = [
    { method: 'hear', textOf: (json) => JSON.stringify(json) },
    { method: 'respond', textOf: (json) => `TestHubot ${JSON.stringify(json)}` }
  ]

  methods.forEach(({ method, textOf }) => {
    describe(`#${method}`, function () {
      cases.forEach(({ prop, json, type, called }) => {
        const typeLabel = type ? `the type '${type}'` : 'no type'
        it(`${called ? 'calls' : 'does not call'} the '${prop}' callback for a message with ${typeLabel}`, async function () {
          const callback = sinon.spy()
          this.robot[method](prop, callback)

          await this.receive(textOf(json), type)

          if (called) {
            expect(callback).to.have.been.calledOnce
            expect(callback.firstCall.args[0].json).to.deep.equal(json)
          } else {
            expect(callback).to.not.have.been.called
          }
        })
      })
    })
  })
})
