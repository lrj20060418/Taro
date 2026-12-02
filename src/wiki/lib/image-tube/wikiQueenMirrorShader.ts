// @ts-nocheck
/**
 * 塔罗镜面：色散环境反射 + 边缘菲涅尔增亮
 * @param {import('three').MeshPhysicalMaterial} material
 */
export function applyChromaticMirrorShader(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.chromaStrength = { value: 0.032 };
    shader.uniforms.envBoost = { value: 1.55 };
    shader.uniforms.rimPower = { value: 2.4 };
    shader.uniforms.rimColor = { value: material.specularColor.clone() };

    if (!shader.fragmentShader.includes("uniform float chromaStrength")) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "void main() {",
        `uniform float chromaStrength;
uniform float envBoost;
uniform float rimPower;
uniform vec3 rimColor;
void main() {`
      );
    }

    shader.fragmentShader = shader.fragmentShader.replace(
      "vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );",
      `
      vec3 _rvChroma = envMapRotation * reflectVec;
      float _c = chromaStrength;
      vec3 _split = vec3(
        textureCubeUV( envMap, normalize( _rvChroma + vec3( _c, 0.0, 0.0 ) ), roughness ).r,
        textureCubeUV( envMap, _rvChroma, roughness ).g,
        textureCubeUV( envMap, normalize( _rvChroma - vec3( _c, 0.0, 0.0 ) ), roughness ).b
      );
      vec4 envMapColor = vec4( _split * envBoost, 1.0 );
      `
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      float _fresnel = pow( 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ), rimPower );
      outgoingLight += rimColor * _fresnel * 0.55;
      #include <opaque_fragment>
      `
    );
    material.userData.queenShader = shader;
  };
  material.customProgramCacheKey = () => "wiki_queen_chroma_mirror_v2";
}
