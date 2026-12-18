import React from 'react';
import { useCustomModuleManager } from './customModule/useCustomModuleManager';
import { CustomModuleHeader } from './customModule/CustomModuleHeader';
import { CustomModuleEditor } from './customModule/CustomModuleEditor';
import { CustomModuleFilterBar } from './customModule/CustomModuleFilterBar';
import { CustomModuleTable } from './customModule/CustomModuleTable';
import { CustomModulePreviewModal } from './customModule/CustomModulePreviewModal';

export const CustomModuleManager: React.FC = () => {
  const {
    modules,
    loading,
    searchQuery,
    setSearchQuery,
    filterStatus,
    setFilterStatus,
    isEditing,
    setIsEditing,
    editingId,
    title,
    slug,
    setSlug,
    category,
    setCategory,
    icon,
    setIcon,
    showInMenu,
    setShowInMenu,
    isActive,
    setIsActive,
    contentJson,
    setContentJson,
    jsonError,
    setJsonError,
    editorTab,
    setEditorTab,
    previewModalModule,
    setPreviewModalModule,
    saving,
    fetchModules,
    handleOpenCreate,
    handleOpenEdit,
    handleTitleChange,
    validateJson,
    handleFormatJson,
    handleApplyPreset,
    handleSave,
    handleToggleState,
    handleDelete,
    filteredModules,
  } = useCustomModuleManager();

  return (
    <div className="space-y-6 font-sans">
      <CustomModuleHeader
        fetchModules={fetchModules}
        handleOpenCreate={handleOpenCreate}
      />
      <CustomModuleEditor
        isEditing={isEditing}
        editingId={editingId}
        setIsEditing={setIsEditing}
        title={title}
        handleTitleChange={handleTitleChange}
        slug={slug}
        setSlug={setSlug}
        category={category}
        setCategory={setCategory}
        icon={icon}
        setIcon={setIcon}
        isActive={isActive}
        setIsActive={setIsActive}
        showInMenu={showInMenu}
        setShowInMenu={setShowInMenu}
        handleApplyPreset={handleApplyPreset}
        handleFormatJson={handleFormatJson}
        editorTab={editorTab}
        setEditorTab={setEditorTab}
        validateJson={validateJson}
        jsonError={jsonError}
        contentJson={contentJson}
        setContentJson={setContentJson}
        setJsonError={setJsonError}
        saving={saving}
        handleSave={handleSave}
      />
      <CustomModuleFilterBar
        filterStatus={filterStatus}
        setFilterStatus={setFilterStatus}
        modules={modules}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
      />
      <CustomModuleTable
        loading={loading}
        filteredModules={filteredModules}
        handleToggleState={handleToggleState}
        setPreviewModalModule={setPreviewModalModule}
        handleOpenEdit={handleOpenEdit}
        handleDelete={handleDelete}
      />
      <CustomModulePreviewModal
        previewModalModule={previewModalModule}
        setPreviewModalModule={setPreviewModalModule}
      />
    </div>
  );
};

export default CustomModuleManager;
