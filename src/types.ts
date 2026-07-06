export type Category = 'PR' | 'Tugas Rumah' | 'Pengingat' | 'Shalat';
export type Priority = 'Rendah' | 'Sedang' | 'Tinggi';
export type Role = 'Admin' | 'Orang Tua' | 'Anak';

export interface User {
  id: string;
  username: string;
  role: Role;
  childId?: string;
  parentId?: string;
}

export interface ChildConfig {
  id: string;
  name: string;
  religion: string;
  routines: string[];
  parentId?: string;
}

export interface Task {
  id: string;
  title: string;
  category: Category;
  priority: Priority;
  completed: boolean;
  createdAt: number;
  assignee: string; // Child name or 'Semua'
}

export interface ShalatLog {
  id: string;
  child: string;
  date: string; // YYYY-MM-DD
  prayer: string; // Routine name
  completed: boolean;
}

export interface Feedback {
  id: string;
  parentId: string;
  childName: string;
  content: string;
  type: 'prestasi' | 'opini';
  createdAt: number;
}

