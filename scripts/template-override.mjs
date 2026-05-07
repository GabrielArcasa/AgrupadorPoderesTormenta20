const loadTemplate = async () => {
    const module = game.modules.get('modulo-agrupamento-poderes');
    if (!module) {
        console.error('Agrupador de Poderes | Módulo não encontrado!');
        return;
    }
    const templatePath = `modules/${module.id}/templates/actor/parts/lists/list-powers-folders.hbs`;
    
    try {
        const response = await fetch(templatePath);
        if (response.ok) {
            cachedTemplateContent = await response.text();
            console.log('Agrupador de Poderes | Template carregado com sucesso.');
        } else {
            console.error('Agrupador de Poderes | Falha ao carregar arquivo de template:', templatePath);
        }
    } catch (e) {
        console.error('Agrupador de Poderes | Erro no fetch do template:', e);
    }
};

let cachedTemplateContent = null;
loadTemplate();

Hooks.on('getActorSheetData', (app, sheetData) => {
    const actor = app.document || app.actor;
    if (!actor || (actor.type !== 'character' && actor.type !== 'npc')) return;

    if (window.PowerFolderManager) {
        window.PowerFolderManager.prepareActorData(actor, sheetData);
        sheetData.usePowerFolders = actor.getFlag('tormenta20', 'usePowerFolders') || false;
    }
});

Hooks.on('renderActorSheet', async (app, html, data) => {
    const actor = app.document || app.actor;
    if (!actor || (actor.type !== 'character' && actor.type !== 'npc')) return;

    const usePowerFolders = actor.getFlag('tormenta20', 'usePowerFolders') || false;
    console.log('Agrupador de Poderes | Renderizando ficha. Modo agrupamento:', usePowerFolders);

    if (usePowerFolders) {
        let powersSection = html.find('.tab.powers');
        if (powersSection.length === 0) powersSection = html.find('.list-powers');
        
        console.log('Agrupador de Poderes | Seção de poderes encontrada:', powersSection.length > 0);

        if (powersSection.length > 0) {
            if (!cachedTemplateContent) {
                console.log('Agrupador de Poderes | Template não cacheado, tentando carregar...');
                await loadTemplate();
            }

            if (cachedTemplateContent) {
                try {
                    if (window.PowerFolderManager) {
                        window.PowerFolderManager.prepareActorData(actor, data);
                    }
                    
                    const renderedHtml = Handlebars.compile(cachedTemplateContent)(data);
                    powersSection.html(renderedHtml);
                    app.activateListeners(powersSection);
                    console.log('Agrupador de Poderes | HTML injetado com sucesso.');
                } catch (err) {
                    console.error('Agrupador de Poderes | Erro ao compilar template:', err);
                }
            }
        }
    }

    if (window.ToggleInjector) {
        window.ToggleInjector.injectControls(app, html, actor);
    }
});
