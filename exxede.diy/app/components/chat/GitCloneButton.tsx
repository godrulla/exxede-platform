import React from 'react';
import { IconButton } from '~/components/ui/IconButton';
import { useLanguage } from '~/lib/hooks/useLanguage';

export function GitCloneButton() {
  const { language } = useLanguage();

  const handleGitClone = () => {
    // TODO: Implement git clone functionality
    console.log('Git clone functionality not implemented yet');
  };

  return (
    <IconButton
      icon="i-ph:git-branch"
      onClick={handleGitClone}
      className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
      title={language === 'es' ? 'Clonar repositorio' : 'Clone repository'}
    />
  );
}

export default GitCloneButton;