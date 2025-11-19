import { RagStatus } from './types';

export const BRAND_COLORS = {
  blue: '#0277B6',
  green: '#008001',
  orange: '#FF7518',
  black: '#000000',
};

export const RAG_COLORS = {
  Red: '#DC2626', // Red-600
  Amber: '#FF7518', // Brand Orange
  Green: '#008001', // Brand Green
  'N/A': '#94A3B8', // Slate-400
};

export const RAG_BG_COLORS = {
  Red: '#FEE2E2',
  Amber: '#FFF1E8',
  Green: '#E6F2E6',
  'N/A': '#F1F5F9',
};

export const RAG_VALUE: Record<RagStatus, number> = {
  'Red': 1,
  'Amber': 2,
  'Green': 3,
  'N/A': 0,
};

export const SCORING_THRESHOLDS = {
  Red: 39,   // 0-39
  Amber: 69, // 40-69
  Green: 100 // 70-100
};