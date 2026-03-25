import { supabaseStore } from '../stores/supabase';

export interface Project {
  id: string;
  name: string;
  description?: string;
  user_id: string;
  created_at: string;
  updated_at: string;
  last_opened_at?: string;
  status: 'active' | 'completed' | 'archived';
  data: {
    framework?: string;
    language?: string;
    files?: number;
    size?: number;
  };
  chat_history: ChatMessage[];
  collaborators?: string[];
  settings: {
    theme: string;
    language: string;
    aiProvider: string;
  };
}

export interface ChatMessage {
  id: string;
  project_id: string;
  user_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  metadata?: {
    model?: string;
    provider?: string;
    tokens?: number;
  };
}

export interface ProjectStats {
  total_projects: number;
  active_projects: number;
  completed_projects: number;
  archived_projects: number;
  total_files: number;
  total_messages: number;
  last_activity: string;
}

// Mock data for development
const mockProjects: Project[] = [
  {
    id: 'proj-1',
    name: 'Mi Primera App React',
    description: 'Una aplicación de tareas con React y TypeScript',
    user_id: 'user-123',
    created_at: '2024-01-15T10:00:00Z',
    updated_at: '2024-01-20T14:30:00Z',
    last_opened_at: '2024-01-20T14:30:00Z',
    status: 'active',
    data: {
      framework: 'React',
      language: 'TypeScript',
      files: 15,
      size: 2048,
    },
    chat_history: [
      {
        id: 'msg-1',
        project_id: 'proj-1',
        user_id: 'user-123',
        role: 'user',
        content: 'Crea una aplicación de tareas con React',
        timestamp: '2024-01-15T10:00:00Z',
      },
      {
        id: 'msg-2',
        project_id: 'proj-1',
        user_id: 'user-123',
        role: 'assistant',
        content: 'Perfecto! Voy a crear una aplicación de tareas moderna con React y TypeScript.',
        timestamp: '2024-01-15T10:01:00Z',
        metadata: {
          model: 'claude-3-sonnet',
          provider: 'anthropic',
          tokens: 150,
        },
      },
    ],
    collaborators: [],
    settings: {
      theme: 'dark',
      language: 'es',
      aiProvider: 'anthropic',
    },
  },
  {
    id: 'proj-2',
    name: 'Dashboard Analytics',
    description: 'Panel de control con gráficos y métricas',
    user_id: 'user-123',
    created_at: '2024-01-10T09:00:00Z',
    updated_at: '2024-01-18T16:45:00Z',
    last_opened_at: '2024-01-18T16:45:00Z',
    status: 'completed',
    data: {
      framework: 'Next.js',
      language: 'TypeScript',
      files: 28,
      size: 4096,
    },
    chat_history: [
      {
        id: 'msg-3',
        project_id: 'proj-2',
        user_id: 'user-123',
        role: 'user',
        content: 'Necesito un dashboard con gráficos para analytics',
        timestamp: '2024-01-10T09:00:00Z',
      },
    ],
    collaborators: [],
    settings: {
      theme: 'dark',
      language: 'es',
      aiProvider: 'anthropic',
    },
  },
  {
    id: 'proj-3',
    name: 'API REST con Node.js',
    description: 'Backend para aplicación móvil',
    user_id: 'user-123',
    created_at: '2024-01-05T11:00:00Z',
    updated_at: '2024-01-12T13:20:00Z',
    last_opened_at: '2024-01-12T13:20:00Z',
    status: 'archived',
    data: {
      framework: 'Express',
      language: 'JavaScript',
      files: 12,
      size: 1024,
    },
    chat_history: [],
    collaborators: [],
    settings: {
      theme: 'dark',
      language: 'es',
      aiProvider: 'openai',
    },
  },
];

// Mock Supabase database client
const mockDatabase = {
  projects: {
    select: async (query: string = '*') => {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 300));

      const currentUser = supabaseStore.get().user;

      if (!currentUser) {
        throw new Error('User not authenticated');
      }

      return {
        data: mockProjects.filter((p) => p.user_id === currentUser.id),
        error: null,
      };
    },

    insert: async (project: Omit<Project, 'id' | 'created_at' | 'updated_at'>) => {
      await new Promise((resolve) => setTimeout(resolve, 500));

      const newProject: Project = {
        ...project,
        id: `proj-${Date.now()}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      mockProjects.push(newProject);

      return {
        data: [newProject],
        error: null,
      };
    },

    update: async (id: string, updates: Partial<Project>) => {
      await new Promise((resolve) => setTimeout(resolve, 400));

      const projectIndex = mockProjects.findIndex((p) => p.id === id);

      if (projectIndex === -1) {
        return {
          data: null,
          error: { message: 'Project not found' },
        };
      }

      mockProjects[projectIndex] = {
        ...mockProjects[projectIndex],
        ...updates,
        updated_at: new Date().toISOString(),
      };

      return {
        data: [mockProjects[projectIndex]],
        error: null,
      };
    },

    delete: async (id: string) => {
      await new Promise((resolve) => setTimeout(resolve, 300));

      const projectIndex = mockProjects.findIndex((p) => p.id === id);

      if (projectIndex === -1) {
        return {
          data: null,
          error: { message: 'Project not found' },
        };
      }

      const deletedProject = mockProjects.splice(projectIndex, 1)[0];

      return {
        data: [deletedProject],
        error: null,
      };
    },
  },

  chat_messages: {
    select: async (projectId: string) => {
      await new Promise((resolve) => setTimeout(resolve, 200));

      const project = mockProjects.find((p) => p.id === projectId);

      if (!project) {
        return {
          data: [],
          error: { message: 'Project not found' },
        };
      }

      return {
        data: project.chat_history,
        error: null,
      };
    },

    insert: async (message: Omit<ChatMessage, 'id' | 'timestamp'>) => {
      await new Promise((resolve) => setTimeout(resolve, 300));

      const newMessage: ChatMessage = {
        ...message,
        id: `msg-${Date.now()}`,
        timestamp: new Date().toISOString(),
      };

      const project = mockProjects.find((p) => p.id === message.project_id);

      if (project) {
        project.chat_history.push(newMessage);
      }

      return {
        data: [newMessage],
        error: null,
      };
    },
  },
};

// Project management functions
export const getAllProjects = async (): Promise<Project[]> => {
  try {
    const { data, error } = await mockDatabase.projects.select('*');

    if (error) {
      throw error;
    }

    return data || [];
  } catch (error) {
    console.error('Get all projects error:', error);
    throw error;
  }
};

export const getProjectById = async (id: string): Promise<Project | null> => {
  try {
    const projects = await getAllProjects();
    return projects.find((p) => p.id === id) || null;
  } catch (error) {
    console.error('Get project by ID error:', error);
    return null;
  }
};

export const createProject = async (
  name: string,
  description?: string,
  data?: Partial<Project['data']>,
): Promise<Project> => {
  try {
    const currentUser = supabaseStore.get().user;

    if (!currentUser) {
      throw new Error('User not authenticated');
    }

    const projectData = {
      name,
      description,
      user_id: currentUser.id,
      status: 'active' as const,
      data: {
        framework: data?.framework || 'React',
        language: data?.language || 'TypeScript',
        files: data?.files || 0,
        size: data?.size || 0,
      },
      chat_history: [],
      collaborators: [],
      settings: {
        theme: 'dark',
        language: 'es',
        aiProvider: 'anthropic',
      },
    };

    const { data: newProject, error } = await mockDatabase.projects.insert(projectData);

    if (error) {
      throw error;
    }

    return newProject[0];
  } catch (error) {
    console.error('Create project error:', error);
    throw error;
  }
};

export const updateProject = async (id: string, updates: Partial<Project>): Promise<Project> => {
  try {
    const { data, error } = await mockDatabase.projects.update(id, updates);

    if (error) {
      throw error;
    }

    return data[0];
  } catch (error) {
    console.error('Update project error:', error);
    throw error;
  }
};

export const deleteProject = async (id: string): Promise<void> => {
  try {
    const { error } = await mockDatabase.projects.delete(id);

    if (error) {
      throw error;
    }
  } catch (error) {
    console.error('Delete project error:', error);
    throw error;
  }
};

export const archiveProject = async (id: string): Promise<Project> => {
  return updateProject(id, { status: 'archived' });
};

export const searchProjects = async (query: string): Promise<Project[]> => {
  try {
    const projects = await getAllProjects();

    const lowercaseQuery = query.toLowerCase();

    return projects.filter(
      (project) =>
        project.name.toLowerCase().includes(lowercaseQuery) ||
        project.description?.toLowerCase().includes(lowercaseQuery),
    );
  } catch (error) {
    console.error('Search projects error:', error);
    return [];
  }
};

export const getProjectsByStatus = async (status: Project['status']): Promise<Project[]> => {
  try {
    const projects = await getAllProjects();
    return projects.filter((project) => project.status === status);
  } catch (error) {
    console.error('Get projects by status error:', error);
    return [];
  }
};

export const getRecentProjects = async (limit: number = 5): Promise<Project[]> => {
  try {
    const projects = await getAllProjects();
    return projects
      .sort(
        (a, b) =>
          new Date(b.last_opened_at || b.updated_at).getTime() - new Date(a.last_opened_at || a.updated_at).getTime(),
      )
      .slice(0, limit);
  } catch (error) {
    console.error('Get recent projects error:', error);
    return [];
  }
};

export const getProjectStats = async (): Promise<ProjectStats> => {
  try {
    const projects = await getAllProjects();

    const stats: ProjectStats = {
      total_projects: projects.length,
      active_projects: projects.filter((p) => p.status === 'active').length,
      completed_projects: projects.filter((p) => p.status === 'completed').length,
      archived_projects: projects.filter((p) => p.status === 'archived').length,
      total_files: projects.reduce((sum, p) => sum + (p.data.files || 0), 0),
      total_messages: projects.reduce((sum, p) => sum + p.chat_history.length, 0),
      last_activity:
        projects.length > 0
          ? projects.reduce(
              (latest, p) =>
                new Date(p.last_opened_at || p.updated_at) > new Date(latest)
                  ? p.last_opened_at || p.updated_at
                  : latest,
              projects[0].updated_at,
            )
          : new Date().toISOString(),
    };

    return stats;
  } catch (error) {
    console.error('Get project stats error:', error);
    return {
      total_projects: 0,
      active_projects: 0,
      completed_projects: 0,
      archived_projects: 0,
      total_files: 0,
      total_messages: 0,
      last_activity: new Date().toISOString(),
    };
  }
};

// Chat message functions
export const getChatHistory = async (projectId: string): Promise<ChatMessage[]> => {
  try {
    const { data, error } = await mockDatabase.chat_messages.select(projectId);

    if (error) {
      throw error;
    }

    return data || [];
  } catch (error) {
    console.error('Get chat history error:', error);
    return [];
  }
};

export const addChatMessage = async (
  projectId: string,
  role: ChatMessage['role'],
  content: string,
  metadata?: ChatMessage['metadata'],
): Promise<ChatMessage> => {
  try {
    const currentUser = supabaseStore.get().user;

    if (!currentUser) {
      throw new Error('User not authenticated');
    }

    const messageData = {
      project_id: projectId,
      user_id: currentUser.id,
      role,
      content,
      metadata,
    };

    const { data, error } = await mockDatabase.chat_messages.insert(messageData);

    if (error) {
      throw error;
    }

    return data[0];
  } catch (error) {
    console.error('Add chat message error:', error);
    throw error;
  }
};

// Utility functions
export const formatProjectSize = (bytes: number): string => {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
};

export const formatTimeAgo = (date: string): string => {
  const now = new Date();
  const target = new Date(date);
  const diffMs = now.getTime() - target.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMinutes < 1) {
    return 'hace un momento';
  }

  if (diffMinutes < 60) {
    return `hace ${diffMinutes} minutos`;
  }

  if (diffHours < 24) {
    return `hace ${diffHours} horas`;
  }

  if (diffDays < 7) {
    return `hace ${diffDays} días`;
  }

  return target.toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const getProjectStatusColor = (status: Project['status']): string => {
  switch (status) {
    case 'active':
      return 'text-green-600';
    case 'completed':
      return 'text-blue-600';
    case 'archived':
      return 'text-gray-600';
    default:
      return 'text-gray-600';
  }
};

export const getProjectStatusText = (status: Project['status']): string => {
  switch (status) {
    case 'active':
      return 'Activo';
    case 'completed':
      return 'Completado';
    case 'archived':
      return 'Archivado';
    default:
      return 'Desconocido';
  }
};
