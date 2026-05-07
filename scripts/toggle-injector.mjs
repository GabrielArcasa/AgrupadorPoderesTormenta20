export class ToggleInjector {
    static init() {
    }

    static injectControls(app, html, actor) {
        let powersSection = html.find('.tab.powers');
        if (powersSection.length === 0) powersSection = html.find('.list-powers');
        if (powersSection.length === 0) return;

        if (html.find('.toggle-power-folders').length === 0) {
            const headerControls = powersSection.find('.item-header .item-controls');
            if (headerControls.length > 0) {
                const usePowerFolders = actor.getFlag('tormenta20', 'usePowerFolders') || false;
                const toggleHtml = `
                    <a class="item-control toggle-power-folders" title="${usePowerFolders ? 'Desativar Agrupamento' : 'Ativar Agrupamento'}">
                        <i class="fas ${usePowerFolders ? 'fa-toggle-on' : 'fa-toggle-off'}"></i>
                    </a>`;
                headerControls.prepend(toggleHtml);
            }
        }

        this.setupEventListeners(app, html, actor);
    }
    
    static setupEventListeners(app, html, actor) {
        const usePowerFolders = actor.getFlag('tormenta20', 'usePowerFolders') || false;
        
        const clickSelectors = '.toggle-power-folders, .folder-create, .item-create, [data-action="toggle-folder"], [data-action="rename-folder"], [data-action="delete-folder"]';
        html.find(clickSelectors).off('click');
        
        if (usePowerFolders) {
            html.find('.power-item, .folder-header').off('dragstart').off('drop').off('dragover');
        }

        html.find('.toggle-power-folders').on('click', async (event) => {
            event.preventDefault();
            event.stopPropagation();
            const currentMode = actor.getFlag('tormenta20', 'usePowerFolders') || false;
            await actor.setFlag('tormenta20', 'usePowerFolders', !currentMode);
            app.render(true);
        });

        html.find('.folder-create').on('click', async (event) => {
            event.preventDefault();
            event.stopPropagation();
            if (window.PowerFolderManager) {
                await window.PowerFolderManager.promptCreateFolder(actor);
                app.render(true);
            }
        });

        html.find('.item-create').on('click', (event) => {
            if (typeof app._onItemCreate === 'function') {
                app._onItemCreate(event);
            }
        });

        html.find('[data-action="toggle-folder"]').on('click', async (event) => {
            event.preventDefault();
            event.stopPropagation();
            const folderId = $(event.currentTarget).data('folder-id') || $(event.currentTarget).closest('.folder-header').data('folder-id');
            if (window.PowerFolderManager && folderId) {
                await window.PowerFolderManager.toggleCollapse(actor, folderId);
                app.render(true);
            }
        });

        html.find('[data-action="rename-folder"]').on('click', async (event) => {
            event.preventDefault();
            event.stopPropagation();
            const folderElement = $(event.currentTarget).closest('.power-folder');
            const folderId = folderElement.data('folder-id');
            const folderName = folderElement.find('.folder-name').text();
            if (window.PowerFolderManager && folderId) {
                await window.PowerFolderManager.promptRenameFolder(actor, folderId, folderName);
                app.render(true);
            }
        });

        html.find('[data-action="delete-folder"]').on('click', async (event) => {
            event.preventDefault();
            event.stopPropagation();
            const folderId = $(event.currentTarget).closest('.power-folder').data('folder-id');
            
            const DialogV2 = foundry.applications?.api?.DialogV2 || Dialog;
            const confirm = await DialogV2.confirm({
                window: { title: "Excluir Agrupador" },
                content: "<p>Tem certeza que deseja excluir este agrupador? Os poderes não serão excluídos.</p>",
                modal: true,
                yes: { label: "Excluir", icon: "fas fa-trash" },
                no: { label: "Cancelar", icon: "fas fa-times" }
            });

            if (confirm && window.PowerFolderManager && folderId) {
                await window.PowerFolderManager.deleteFolder(actor, folderId);
                app.render(true);
            }
        });

        this.setupDragAndDrop(app, html, actor);
    }

    static setupDragAndDrop(app, html, actor) {
        const usePowerFolders = actor.getFlag('tormenta20', 'usePowerFolders') || false;
        
        if (!usePowerFolders) return;

        html.find('.power-item').attr('draggable', true).on('dragstart', (event) => {
            const powerId = $(event.currentTarget).data('item-id');
            const item = actor.items.get(powerId);
            if (!item) return;

            const dragData = {
                type: "Item",
                uuid: item.uuid,
                powerId: powerId,
                fromFolder: $(event.currentTarget).closest('.power-folder').data('folder-id'),
                actorId: actor.id,
                isPowerFolderDrag: true
            };
            event.originalEvent.dataTransfer.setData("text/plain", JSON.stringify(dragData));
        });

        html.find('.folder-header').attr('draggable', true).on('dragstart', (event) => {
            const folderId = $(event.currentTarget).data('folder-id');
            const dragData = {
                type: "PowerFolder",
                folderId: folderId,
                actorId: actor.id
            };
            event.originalEvent.dataTransfer.setData("text/plain", JSON.stringify(dragData));
        });

        html.find('.power-folder, .loose-powers-container').on('dragover', (event) => {
            event.preventDefault();
            $(event.currentTarget).addClass('drag-over');
        }).on('dragleave', (event) => {
            $(event.currentTarget).removeClass('drag-over');
        }).on('drop', async (event) => {
            event.preventDefault();
            $(event.currentTarget).removeClass('drag-over');
            
            try {
                const data = JSON.parse(event.originalEvent.dataTransfer.getData("text/plain"));
                if (data.actorId && data.actorId !== actor.id) return; // Não permitir drag entre atores diferentes por enquanto

                const targetElement = $(event.currentTarget);
                const targetFolderId = targetElement.data('folder-id'); // undefined se for loose-powers-container

                if (data.type === "Item" || data.type === "PowerInFolder") {
                    const powerId = data.powerId || (data.uuid ? data.uuid.split('.').pop() : null);
                    if (!powerId) return;

                    if (targetFolderId) {
                        if (window.PowerFolderManager) {
                            await window.PowerFolderManager.addPowerToFolder(actor, targetFolderId, powerId);
                            app.render(true);
                        }
                    } else if (targetElement.hasClass('loose-powers-container')) {
                        if (window.PowerFolderManager) {
                            const folders = window.PowerFolderManager.getFolders(actor);
                            for (const folder of folders) {
                                await window.PowerFolderManager.removePowerFromFolder(actor, folder.id, powerId);
                            }
                            app.render(true);
                        }
                    }
                } 
                else if (data.type === "PowerFolder" && targetFolderId && data.folderId !== targetFolderId) {
                    if (window.PowerFolderManager) {
                        await window.PowerFolderManager.reorderFolders(actor, data.folderId, targetFolderId);
                        app.render(true);
                    }
                }
            } catch (e) {
                console.warn('Agrupador de Poderes | Falha no processamento do Drop:', e);
            }
        });
    }
}
