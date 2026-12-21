---
description: Redacta el issue y la descripción de la PR de un ticket a partir de la rama actual (uso /brief APP3-018)
argument-hint: <código del ticket, p. ej. APP3-018>
allowed-tools: Bash(git status:*), Bash(git log:*), Bash(git diff:*), Bash(git branch:*), Bash(git rev-parse:*), Bash(git merge-base:*), Read, Grep, Glob
---

Ticket: `$ARGUMENTS`

Si no hay código de ticket, pídemelo y para.

Quiero escribir lo mínimo: tú deduces casi todo y yo solo confirmo o corrijo.

## Límites

- Solo escribes texto. No hagas commit ni push, no crees ramas, issues ni PR,
  no edites archivos del proyecto y no llames a GitHub (ni `gh` ni ningún MCP).
- Qué decidí y por qué no lo deduces nunca, aunque el diff lo sugiera.
  Si no te lo doy, deja el hueco: `<!-- TODO: ¿por qué …? -->` con la pregunta concreta.
- No digas que los tests están en verde ni que probé algo en el móvil:
  eso lo propones y lo confirmo yo.

## 1. Mira qué ha cambiado

Ejecuta, en este orden:

- `git branch --show-current`
- `git log --oneline main..HEAD` (commits de la rama que no están en `main`)
- `git diff --stat main...HEAD` (archivos tocados en esos commits)
- `git status --short` y `git diff --stat` (cambios sin commit, también los preparados)

Si estás en `main`, no hay commits propios: trabaja solo con los cambios sin commit.
Lee los diffs que necesites para entender el cambio (`git diff main...HEAD -- <archivo>`,
`git diff -- <archivo>`), sin leer de más.

## 2. Propuesta y una sola pregunta

En un único mensaje, corto, enséñame lo que deduces, numerado para que pueda
corregir por número:

1. **Qué pide el ticket:** una o dos líneas.
2. **Cómo se comprueba:** qué mirar en el móvil, en una o dos líneas.
3. **Cómo lo he probado:** los tests nuevos o ajustados que ves en el diff
   (cuántos y qué comprueban) y la prueba manual en el móvil que propones.
4. **Cambios dudosos:** commits o cambios que no parecen del ticket y cosas que parece
   que añadió la IA sin pedirlo (tests o validaciones de más, refactors, renombres,
   dependencias, estilos…). Una viñeta cada uno, con el archivo o el hash corto.
   Si no hay, «Ninguno».

Debajo, la única pregunta: **¿Qué decidiste y por qué?** (una frase).

Pregunta en texto, no con `AskUserQuestion`. Espera mi respuesta. Yo contestaré «ok»
o corregiré lo que falle, y te daré el porqué. Si corrijo algo, usa mi versión tal cual.

## 3. Redacta los dos textos

En español, breves, sin vocabulario técnico que no haga falta.
Formato pegable desde el terminal: líneas de menos de ~100 caracteres,
una línea en blanco después de cada encabezado, tablas solo con celdas cortas
(los detalles en viñetas debajo).

- Prompts no guardados: «Ninguno.», salvo que yo te diga otra cosa.
- Número de issue: no lo preguntes. Deja `Closes #` sin número y lo pongo yo al final.

### Issue

Título: `$ARGUMENTS · <qué se quiere, corto>`

```
Qué se quiere: …

Cómo se comprueba: …
```

### Descripción de la PR

Título: `$ARGUMENTS · <lo mismo que el issue>`

```
## Ticket

`$ARGUMENTS` · Closes #

## Qué hice yo

<lo que pide el ticket y cómo lo resolví, en pocas líneas>

**Por qué:** <mi frase, tal cual; si no la tengo, el TODO>

## Cómo lo he probado

- [x] <tests: cuántos nuevos y ajustados, y qué comprueban>

**Prueba manual en el móvil:**

- [x] <caso> → <lo que se ve>

## Commits que no son del ticket

<uno por viñeta con su hash corto y qué hace, o «Ninguno.»>

## Lo que añadió la IA sin pedirlo

<una viñeta por cosa y si se queda o no, o «Nada.»>

## Prompts no guardados

Ninguno.

## Dudas para el revisor

<una por viñeta, o «Ninguna.»>
```

## 4. Enséñamelos

Muestra los dos textos, cada uno en su bloque de código para copiarlo.
Debajo, una línea que recuerde poner el número en `Closes #` (o quitar la línea
si no hay issue) y la lista de TODO que queden, si hay.
No los guardes en ningún sitio ni los publiques.
