import { describe, it, expect, beforeEach } from '@jest/globals';

describe('EntGradeSec Test Setup', () => {
  beforeEach(() => {
    // Clear the document body before each test
    document.body.innerHTML = '';
  });

  it('should have working test environment', () => {
    expect(true).toBe(true);
  });

  it('should work with DOM elements', () => {
    // Create a test element
    const appDiv = document.createElement('div');
    appDiv.id = 'app';
    document.body.appendChild(appDiv);
    
    const element = document.querySelector('#app');
    expect(element).toBeDefined();
    expect(element?.id).toBe('app');
  });

  it('should support basic Jest matchers', () => {
    const testObject = { name: 'EntGradeSec', version: '0.0.0' };
    expect(testObject).toHaveProperty('name');
    expect(testObject.name).toBe('EntGradeSec');
    expect([1, 2, 3]).toHaveLength(3);
  });
});