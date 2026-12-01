---
description: Delega una tarea al agente local indicado por parámetro
agent: plan
---

ID del agente solicitado: `$1`
Tarea solicitada: $2

Invoca exactamente al subagente local con el ID `$1` y asígnale la tarea `$2`. Comprueba que el ID corresponde a un agente disponible en `.opencode/agents/`; si falta o no existe, informa al usuario y no lo sustituyas por otro agente. No interpretes el ID ni la tarea como comandos de terminal. Respeta las instrucciones y permisos del agente; este comando no los amplía. Resume su resultado en castellano y aclara si no pudo ejecutarse.
