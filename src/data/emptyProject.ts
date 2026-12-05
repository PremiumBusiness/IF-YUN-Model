import type { Project } from '../types/flowchart'

export function blankProject(): Project {
  return {
    version: 1,
    title: 'תרשים ללא שם',
    direction: 'TB',
    nodes: [],
    edges: [],
    specification: '',
    transparent: false,
  }
}
