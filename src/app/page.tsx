'use client';

import { HomeSkeleton } from '@/presentation/components/atoms/HomeSkeleton';
import { CoupleWorkspaceShell } from '@/presentation/components/organisms/CoupleWorkspaceShell';
import { OnboardingWizard } from '@/presentation/components/organisms/OnboardingWizard';
import { useCoupleWorkspace } from '@/presentation/hooks/useCoupleWorkspace';

export default function HomePage() {
  const { workspace, isLoading, authUser, actions } = useCoupleWorkspace();

  if (isLoading) {
    return <HomeSkeleton />;
  }

  if (!workspace) {
    return (
      <OnboardingWizard
        key={authUser?.email ?? 'guest'}
        authUser={authUser}
        onSignInWithGoogle={actions.signInWithGoogle}
        onCreateSpace={actions.createSpace}
        onJoinSpace={actions.joinSpace}
        onPreviewCode={actions.previewSpaceByCode}
      />
    );
  }

  return <CoupleWorkspaceShell workspace={workspace} actions={actions} />;
}
