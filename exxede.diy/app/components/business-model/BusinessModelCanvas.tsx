import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '~/lib/hooks/useLanguage';
import type {
  BusinessModelFramework,
  BusinessModelData,
  BusinessModelSection,
  BusinessModelField,
} from '~/lib/types/business-model';

interface BusinessModelCanvasProps {
  framework: BusinessModelFramework;
  businessModelData: BusinessModelData | null;
  onChange: (data: BusinessModelData) => void;
}

interface FieldValue {
  value: string | string[] | number;
  lastUpdated: Date;
}

export function BusinessModelCanvas({ framework, businessModelData, onChange }: BusinessModelCanvasProps) {
  const { t, language } = useLanguage();
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [fieldValues, setFieldValues] = useState<Record<string, FieldValue>>({});
  const [completionStats, setCompletionStats] = useState<{ completed: number; total: number }>({
    completed: 0,
    total: 0,
  });
  const [validationErrors, setValidationErrors] = useState<Record<string, string[]>>({});

  // Initialize field values from business model data
  useEffect(() => {
    if (businessModelData) {
      const initialValues: Record<string, FieldValue> = {};

      framework.sections.forEach((section) => {
        section.fields.forEach((field) => {
          const sectionData = businessModelData.data[section.id] || {};
          const value = sectionData[field.id] || getDefaultFieldValue(field);
          initialValues[`${section.id}.${field.id}`] = {
            value,
            lastUpdated: new Date(),
          };
        });
      });

      setFieldValues(initialValues);
    }
  }, [businessModelData, framework]);

  // Update completion stats
  useEffect(() => {
    const totalFields = framework.sections.reduce((sum, section) => sum + section.fields.length, 0);
    const completedFields = Object.values(fieldValues).filter((fieldValue) => {
      const value = fieldValue.value;

      if (Array.isArray(value)) {
        return value.length > 0;
      }

      return value !== '' && value !== null && value !== undefined;
    }).length;

    setCompletionStats({ completed: completedFields, total: totalFields });
  }, [fieldValues, framework]);

  const getDefaultFieldValue = (field: BusinessModelField) => {
    switch (field.type) {
      case 'multi-select':
        return [];
      case 'number':
      case 'currency':
      case 'percentage':
        return 0;
      default:
        return '';
    }
  };

  const validateField = (field: BusinessModelField, value: any): string[] => {
    const errors: string[] = [];

    if (field.required && (!value || (Array.isArray(value) && value.length === 0) || value === '')) {
      errors.push('Este campo es obligatorio');
    }

    if (field.validation) {
      const { min, max, pattern } = field.validation;

      if (typeof value === 'string') {
        if (min && value.length < min) {
          errors.push(`Debe tener al menos ${min} caracteres`);
        }

        if (max && value.length > max) {
          errors.push(`No puede tener más de ${max} caracteres`);
        }

        if (pattern && !new RegExp(pattern).test(value)) {
          errors.push('Formato inválido');
        }
      } else if (typeof value === 'number') {
        if (min !== undefined && value < min) {
          errors.push(`Debe ser mayor o igual a ${min}`);
        }

        if (max !== undefined && value > max) {
          errors.push(`Debe ser menor o igual a ${max}`);
        }
      }
    }

    return errors;
  };

  const handleFieldChange = (section: BusinessModelSection, field: BusinessModelField, value: any) => {
    const fieldKey = `${section.id}.${field.id}`;

    // Validate field
    const errors = validateField(field, value);
    setValidationErrors((prev) => ({
      ...prev,
      [fieldKey]: errors,
    }));

    // Update field value
    setFieldValues((prev) => ({
      ...prev,
      [fieldKey]: {
        value,
        lastUpdated: new Date(),
      },
    }));

    // Update business model data
    if (businessModelData) {
      const updatedData = { ...businessModelData };

      if (!updatedData.data[section.id]) {
        updatedData.data[section.id] = {};
      }

      updatedData.data[section.id][field.id] = value;

      onChange(updatedData);
    }
  };

  const getFieldValue = (section: BusinessModelSection, field: BusinessModelField) => {
    const fieldKey = `${section.id}.${field.id}`;
    return fieldValues[fieldKey]?.value || getDefaultFieldValue(field);
  };

  const getFieldErrors = (section: BusinessModelSection, field: BusinessModelField) => {
    const fieldKey = `${section.id}.${field.id}`;
    return validationErrors[fieldKey] || [];
  };

  const getSectionCompleteness = (section: BusinessModelSection) => {
    const totalFields = section.fields.length;
    const completedFields = section.fields.filter((field) => {
      const value = getFieldValue(section, field);

      if (Array.isArray(value)) {
        return value.length > 0;
      }

      return value !== '' && value !== null && value !== undefined;
    }).length;

    return { completed: completedFields, total: totalFields, percentage: (completedFields / totalFields) * 100 };
  };

  const renderField = (section: BusinessModelSection, field: BusinessModelField) => {
    const value = getFieldValue(section, field);
    const errors = getFieldErrors(section, field);
    const hasErrors = errors.length > 0;

    const baseInputClasses = `w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors ${
      hasErrors
        ? 'border-red-300 bg-red-50 dark:border-red-600 dark:bg-red-900/20'
        : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700'
    } text-gray-900 dark:text-white`;

    switch (field.type) {
      case 'textarea':
        return (
          <div className="space-y-2">
            <textarea
              value={value as string}
              onChange={(e) => handleFieldChange(section, field, e.target.value)}
              placeholder={field.placeholder}
              rows={4}
              className={`${baseInputClasses} resize-none`}
            />
            {field.helpText && <p className="text-sm text-gray-500 dark:text-gray-400">{field.helpText}</p>}
            {errors.map((error, index) => (
              <p key={index} className="text-sm text-red-600 dark:text-red-400">
                {error}
              </p>
            ))}
          </div>
        );

      case 'select':
        return (
          <div className="space-y-2">
            <select
              value={value as string}
              onChange={(e) => handleFieldChange(section, field, e.target.value)}
              className={baseInputClasses}
            >
              <option value="">Selecciona una opción</option>
              {field.options?.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            {field.helpText && <p className="text-sm text-gray-500 dark:text-gray-400">{field.helpText}</p>}
            {errors.map((error, index) => (
              <p key={index} className="text-sm text-red-600 dark:text-red-400">
                {error}
              </p>
            ))}
          </div>
        );

      case 'multi-select':
        return (
          <div className="space-y-2">
            <div className="space-y-2">
              {field.options?.map((option) => (
                <label key={option} className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={(value as string[]).includes(option)}
                    onChange={(e) => {
                      const currentValues = value as string[];
                      const newValues = e.target.checked
                        ? [...currentValues, option]
                        : currentValues.filter((v) => v !== option);
                      handleFieldChange(section, field, newValues);
                    }}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">{option}</span>
                </label>
              ))}
            </div>
            {field.helpText && <p className="text-sm text-gray-500 dark:text-gray-400">{field.helpText}</p>}
            {errors.map((error, index) => (
              <p key={index} className="text-sm text-red-600 dark:text-red-400">
                {error}
              </p>
            ))}
          </div>
        );

      case 'number':
      case 'currency':
      case 'percentage':
        return (
          <div className="space-y-2">
            <div className="relative">
              {field.type === 'currency' && (
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 dark:text-gray-400">
                  $
                </span>
              )}
              <input
                type="number"
                value={value as number}
                onChange={(e) => handleFieldChange(section, field, parseFloat(e.target.value) || 0)}
                placeholder={field.placeholder}
                className={`${baseInputClasses} ${field.type === 'currency' ? 'pl-8' : ''} ${field.type === 'percentage' ? 'pr-8' : ''}`}
                min={field.validation?.min}
                max={field.validation?.max}
              />
              {field.type === 'percentage' && (
                <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 dark:text-gray-400">
                  %
                </span>
              )}
            </div>
            {field.helpText && <p className="text-sm text-gray-500 dark:text-gray-400">{field.helpText}</p>}
            {errors.map((error, index) => (
              <p key={index} className="text-sm text-red-600 dark:text-red-400">
                {error}
              </p>
            ))}
          </div>
        );

      default:
        return (
          <div className="space-y-2">
            <input
              type="text"
              value={value as string}
              onChange={(e) => handleFieldChange(section, field, e.target.value)}
              placeholder={field.placeholder}
              className={baseInputClasses}
            />
            {field.helpText && <p className="text-sm text-gray-500 dark:text-gray-400">{field.helpText}</p>}
            {errors.map((error, index) => (
              <p key={index} className="text-sm text-red-600 dark:text-red-400">
                {error}
              </p>
            ))}
          </div>
        );
    }
  };

  const renderSection = (section: BusinessModelSection) => {
    const completeness = getSectionCompleteness(section);
    const isActive = activeSection === section.id;

    return (
      <motion.div
        key={section.id}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`bg-white dark:bg-gray-800 rounded-lg border transition-colors ${
          isActive
            ? 'border-blue-500 shadow-lg'
            : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
        }`}
      >
        <div className="p-4 cursor-pointer" onClick={() => setActiveSection(isActive ? null : section.id)}>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div
                className={`w-3 h-3 rounded-full ${
                  completeness.percentage === 100
                    ? 'bg-green-500'
                    : completeness.percentage > 0
                      ? 'bg-yellow-500'
                      : 'bg-gray-300 dark:bg-gray-600'
                }`}
              ></div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">
                  {section.title}
                  {section.required && <span className="text-red-500 ml-1">*</span>}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {completeness.completed}/{completeness.total} campos completados
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <div className="w-16 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all duration-300 ${
                    completeness.percentage === 100 ? 'bg-green-500' : 'bg-blue-500'
                  }`}
                  style={{ width: `${completeness.percentage}%` }}
                ></div>
              </div>
              <svg
                className={`w-5 h-5 text-gray-400 transform transition-transform ${isActive ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {isActive && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="p-4 pt-0 border-t border-gray-200 dark:border-gray-700">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{section.description}</p>

                <div className="space-y-6">
                  {section.fields.map((field) => (
                    <div key={field.id} className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        {field.name}
                        {field.required && <span className="text-red-500 ml-1">*</span>}
                      </label>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{field.description}</p>
                      {renderField(section, field)}
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    );
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              {businessModelData?.name || framework.name}
            </h2>
            <p className="text-gray-600 dark:text-gray-400">{framework.description}</p>
          </div>

          <div className="flex items-center space-x-4">
            <div className="text-right">
              <div className="text-sm font-medium text-gray-900 dark:text-white">
                {completionStats.completed}/{completionStats.total} campos
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                {Math.round((completionStats.completed / completionStats.total) * 100)}% completado
              </div>
            </div>
            <div className="w-20 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="h-2 bg-blue-500 rounded-full transition-all duration-300"
                style={{ width: `${(completionStats.completed / completionStats.total) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* Sections */}
      <div className="flex-1 overflow-auto p-6">
        <div className="space-y-4">
          {framework.sections.sort((a, b) => b.weight - a.weight).map((section) => renderSection(section))}
        </div>
      </div>
    </div>
  );
}
