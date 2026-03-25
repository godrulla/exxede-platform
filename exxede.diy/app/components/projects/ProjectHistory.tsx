import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  Search,
  Calendar,
  Clock,
  Code,
  MessageCircle,
  Archive,
  Trash2,
  ExternalLink,
  FolderOpen,
  CheckCircle,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { useSupabaseAuth } from '~/lib/hooks/useSupabaseAuth';
import { useLanguage } from '~/lib/hooks/useLanguage';
import {
  getAllProjects,
  getProjectsByStatus,
  searchProjects,
  updateProject,
  deleteProject,
  getProjectStats,
  formatTimeAgo,
  getProjectStatusColor,
  getProjectStatusText,
  type Project,
  type ProjectStats,
} from '~/lib/supabase/database';

interface ProjectHistoryProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenProject?: (project: Project) => void;
}

export function ProjectHistory({ isOpen, onClose, onOpenProject }: ProjectHistoryProps) {
  const { user } = useSupabaseAuth();
  const { t } = useLanguage();
  const [projects, setProjects] = useState<Project[]>([]);
  const [filteredProjects, setFilteredProjects] = useState<Project[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'completed' | 'archived'>('all');
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [stats, setStats] = useState<ProjectStats | null>(null);

  useEffect(() => {
    if (isOpen && user) {
      loadProjects();
      loadStats();
    }
  }, [isOpen, user]);

  useEffect(() => {
    filterProjects();
  }, [projects, searchTerm, filter]);

  const loadProjects = async () => {
    if (!user) {
      return;
    }

    try {
      setLoading(true);

      const userProjects = await getAllProjects();
      setProjects(userProjects);
    } catch (error) {
      console.error('Error loading projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const projectStats = await getProjectStats();
      setStats(projectStats);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const filterProjects = async () => {
    let filtered = projects;

    // Filter by status
    if (filter !== 'all') {
      try {
        filtered = await getProjectsByStatus(filter);
      } catch (error) {
        console.error('Error filtering projects:', error);
        filtered = projects.filter((project) => project.status === filter);
      }
    }

    // Filter by search term
    if (searchTerm) {
      try {
        filtered = await searchProjects(searchTerm);

        if (filter !== 'all') {
          filtered = filtered.filter((project) => project.status === filter);
        }
      } catch (error) {
        console.error('Error searching projects:', error);
        filtered = filtered.filter(
          (project) =>
            project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            project.description?.toLowerCase().includes(searchTerm.toLowerCase()),
        );
      }
    }

    setFilteredProjects(filtered);
  };

  const handleOpenProject = async (project: Project) => {
    try {
      await updateProject(project.id, {
        last_opened_at: new Date().toISOString(),
      });

      if (onOpenProject) {
        onOpenProject(project);
      }

      onClose();
    } catch (error) {
      console.error('Error opening project:', error);
    }
  };

  const handleArchiveProject = async (projectId: string) => {
    try {
      await updateProject(projectId, { status: 'archived' });
      loadProjects();
      loadStats();
    } catch (error) {
      console.error('Error archiving project:', error);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (window.confirm(t('projects.deleteConfirm'))) {
      try {
        await deleteProject(projectId);
        loadProjects();
        loadStats();

        if (selectedProject?.id === projectId) {
          setSelectedProject(null);
        }
      } catch (error) {
        console.error('Error deleting project:', error);
      }
    }
  };

  const getBuildStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="text-green-500" size={16} />;
      case 'failed':
        return <XCircle className="text-red-500" size={16} />;
      case 'pending':
        return <AlertCircle className="text-yellow-500" size={16} />;
      default:
        return <AlertCircle className="text-gray-400" size={16} />;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('es', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  if (!isOpen) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative bg-gradient-to-r from-purple-600 to-blue-600 p-6 text-white">
          <button onClick={onClose} className="absolute right-4 top-4 text-white/80 hover:text-white transition-colors">
            <X size={24} />
          </button>

          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-lg">
              <FolderOpen size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-bold">{t('projects.title')}</h2>
              <p className="text-purple-100">
                {stats ? t('projects.total', { count: stats.total_projects }) : t('common.loading')}
              </p>
            </div>
          </div>

          {/* Search and Filter */}
          <div className="mt-4 flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/70" size={20} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t('projects.searchPlaceholder')}
                className="w-full pl-10 pr-4 py-2 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-white/50"
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as any)}
              className="px-4 py-2 bg-white/20 border border-white/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-white/50"
            >
              <option value="all">{t('projects.all')}</option>
              <option value="active">{t('projects.active')}</option>
              <option value="completed">{t('projects.completed')}</option>
              <option value="archived">{t('projects.archived')}</option>
            </select>
          </div>
        </div>

        {/* Content */}
        <div className="flex h-[calc(90vh-200px)]">
          {/* Project List */}
          <div className="flex-1 overflow-y-auto border-r border-gray-200 dark:border-gray-700">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-500">{t('common.loading')}</p>
                </div>
              </div>
            ) : filteredProjects.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <FolderOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 mb-2">{t('projects.noProjects')}</p>
                  <p className="text-sm text-gray-400">{t('projects.createFirst')}</p>
                </div>
              </div>
            ) : (
              <div className="p-4 space-y-4">
                {filteredProjects.map((project) => (
                  <motion.div
                    key={project.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`p-4 border rounded-lg cursor-pointer transition-all hover:shadow-md ${
                      selectedProject?.id === project.id
                        ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                    onClick={() => setSelectedProject(project)}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-gray-900 dark:text-white truncate">{project.name}</h3>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">{project.description}</p>
                      </div>

                      <div className="flex items-center gap-2 ml-4">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            project.status === 'active'
                              ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400'
                              : project.status === 'completed'
                                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400'
                                : 'bg-gray-100 text-gray-700 dark:bg-gray-900/20 dark:text-gray-400'
                          }`}
                        >
                          {getProjectStatusText(project.status)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                      <div className="flex items-center gap-1">
                        <Code size={14} />
                        <span>
                          {project.data.files || 0} {t('projects.files')}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <MessageCircle size={14} />
                        <span>
                          {project.chat_history.length} {t('projects.messages')}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock size={14} />
                        <span>{formatTimeAgo(project.last_opened_at || project.updated_at)}</span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Project Details */}
          <div className="w-80 bg-gray-50 dark:bg-gray-900 overflow-y-auto">
            {selectedProject ? (
              <div className="p-4 space-y-6">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">{selectedProject.name}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{selectedProject.description}</p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="text-gray-500" size={16} />
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {t('projects.created')}: {formatDate(selectedProject.created_at)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Clock className="text-gray-500" size={16} />
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {t('projects.lastOpened')}:{' '}
                      {formatDate(selectedProject.last_opened_at || selectedProject.updated_at)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-medium text-gray-900 dark:text-white">{t('projects.statistics')}</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
                      <div className="text-2xl font-bold text-purple-600">{selectedProject.data.files || 0}</div>
                      <div className="text-sm text-gray-500">{t('projects.files')}</div>
                    </div>
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">{selectedProject.chat_history.length}</div>
                      <div className="text-sm text-gray-500">{t('projects.messages')}</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <button
                    onClick={() => handleOpenProject(selectedProject)}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                  >
                    <ExternalLink size={16} />
                    {t('projects.open')}
                  </button>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleArchiveProject(selectedProject.id)}
                      className="flex-1 flex items-center justify-center gap-2 py-2 px-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                    >
                      <Archive size={16} />
                      {t('projects.archive')}
                    </button>

                    <button
                      onClick={() => handleDeleteProject(selectedProject.id)}
                      className="flex-1 flex items-center justify-center gap-2 py-2 px-3 bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-300 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/30 transition-colors"
                    >
                      <Trash2 size={16} />
                      {t('projects.delete')}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-500">
                <div className="text-center">
                  <FolderOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <p>{t('projects.selectProject')}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
