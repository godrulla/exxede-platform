export interface ActionCallbackData {
  messageId: string;
  action: {
    type: 'file' | 'shell' | 'start';
    filePath?: string;
    content?: string;
    command?: string;
  };
}

export interface ArtifactCallbackData {
  messageId: string;
  title: string;
  id: string;
  type?: string;
}

export class MessageParser {
  static parseMessage(content: string, messageId: string): {
    artifacts: ArtifactCallbackData[];
    actions: ActionCallbackData[];
  } {
    const artifacts: ArtifactCallbackData[] = [];
    const actions: ActionCallbackData[] = [];

    // Parse exxedeArtifact tags
    const artifactRegex = /<exxedeArtifact\s+id="([^"]+)"\s+title="([^"]+)"(?:\s+type="([^"]+)")?[^>]*>([\s\S]*?)<\/exxedeArtifact>/g;
    let artifactMatch;

    while ((artifactMatch = artifactRegex.exec(content)) !== null) {
      const [, id, title, type, artifactContent] = artifactMatch;
      
      artifacts.push({
        messageId,
        id,
        title,
        type: type || 'webapp'
      });

      // Parse exxedeAction tags within artifact
      const actionRegex = /<exxedeAction\s+type="([^"]+)"(?:\s+filePath="([^"]+)")?[^>]*>([\s\S]*?)<\/exxedeAction>/g;
      let actionMatch;

      while ((actionMatch = actionRegex.exec(artifactContent)) !== null) {
        const [, actionType, filePath, actionContent] = actionMatch;
        
        const action: ActionCallbackData = {
          messageId,
          action: {
            type: actionType as 'file' | 'shell' | 'start',
          }
        };

        if (actionType === 'file' && filePath) {
          action.action.filePath = filePath;
          action.action.content = actionContent.trim();
        } else if (actionType === 'shell' || actionType === 'start') {
          action.action.command = actionContent.trim();
        }

        actions.push(action);
      }
    }

    return { artifacts, actions };
  }
}

export function parseMessages(content: string, messageId: string) {
  return MessageParser.parseMessage(content, messageId);
}