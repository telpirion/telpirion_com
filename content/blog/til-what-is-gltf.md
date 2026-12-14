title: "Things I learned today: what is glTF and why should you care"
description:
    A quick, plain-language look at the 3D file format that keeps popping up
    across Android XR, Jetpack XR, and game engines.
slug: til-what-is-gltf
image: /images/blog-til-what-is-gltf.jpg
state: published
date: 2026-12-14
tags:
- Android XR
- glTF
- 3D
- Jetpack XR
- GameDev

--------------------------------------------------------------------------------

*A quick, plain-language look at the 3D file format that keeps popping up across Android XR, Jetpack XR, and game engines.*

When you come from 2D mobile apps, technical docs, and cloud tooling into XR and game engines, you run into `.gltf` and `.glb` files almost immediately. Today I spent some time pinning down what glTF actually is, how it differs from traditional 3D authoring formats, and why you see it everywhere in Android XR.

## It's built for shipping 3D, not editing it

The acronym `glTF` stands for GL Transmission Format, an open standard maintained by the Khronos Group (with `glTF 2.0` as the current version). People often call it "the JPEG of 3D."

That nickname makes sense once you separate *authoring* from *delivery*. 3D artists still build assets in tools such as Blender, Autodesk Maya, Maxon ZBrush, or Spline using those apps' full project files. When it's time to put a model inside an app, browser, or XR scene, you export it to glTF so a runtime can download and upload the data to the GPU with minimal extra processing.

## What lives inside a glTF 2.0 asset

A single glTF 2.0 asset can describe much more than a bare shape. Depending on how you export it, the file can carry:

- **Geometry and hierarchy**: 3D meshes, node transforms, and scene structure.
- **Materials and textures**: Physically based rendering (PBR) material definitions and image textures so surfaces react predictably to light across different viewers.
- **Animation and cameras**: Keyframe animations and camera definitions baked right into the asset.
- **Optional extensions**: Standardized add-ons for tighter payloads and richer rendering, such as `KHR_draco_mesh_compression` for mesh compression and `KHR_texture_basisu` for compressed textures.

## The difference between `.gltf` and `.glb`

Both file extensions represent the same glTF 2.0 standard, packaged in two ways. The following table compares when you typically see each format:

| Extension | Packaging | Common use |
| :--- | :--- | :--- |
| `.gltf` | A JSON text file describing the scene, usually paired with separate `.bin` geometry files and texture images (or inline base64 data). | Inspecting structure in a text editor and debugging during development. |
| `.glb` | A single binary file that bundles the JSON description, geometry buffers, and textures together. | Shipping compact, self-contained 3D models inside apps or over a network at runtime. |

## Why it matters for Android XR and game engines

If you're building spatial experiences on Android XR, glTF 2.0 shows up on both sides of the ecosystem:

- **Jetpack XR SDK**: Android XR supports glTF 2.0 (typically saved as `.glb` files) with PBR rendering and a set of official extensions, including `KHR_draco_mesh_compression` and `KHR_texture_basisu`. In Compose for XR, you render a model with `SpatialGltfModel` and `rememberSpatialGltfModelState`. In SceneCore, you load it with `GltfModel.create` and place it with `GltfModelEntity.create`. You can also hand a file URI to Scene Viewer with an `Intent`. One neat constraint I learned along the way: 3D models are visible only when your app runs in Full Space (I plan to write a separate post comparing Home Space and Full Space).
- **Game engines**: Because glTF 2.0 is an open standard instead of a single-vendor format, the same exported asset moves cleanly across engines. Unity supports importing and runtime loading through the official glTFast package (`com.unity.cloud.gltfast`), and both Godot and Unreal Engine support glTF 2.0 workflows.

## The mental model that stuck

I remember glTF with a software analogy: treat a Blender or Maya file like source code, and treat a `.glb` file like the portable compiled artifact you hand to a renderer. If you want to inspect the details yourself, see the [Khronos glTF overview](https://www.khronos.org/glTF/) and the Android Developers guide to [Add 3D models to your app](https://developer.android.com/develop/xr/jetpack-xr-sdk/add-3d-models).
